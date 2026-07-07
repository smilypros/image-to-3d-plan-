/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppSettings, StageAResult, StageBResult } from './types';

// Helper to extract JSON cleanly from model response (removing markdown wrappers if present)
export function extractJsonFromText(text: string): any {
  let cleaned = text.trim();
  
  // Remove markdown code block markers
  const jsonBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/i;
  const match = cleaned.match(jsonBlockRegex);
  if (match && match[1]) {
    cleaned = match[1].trim();
  }

  // Attempt to find the first '{' and the last '}' if parsing fails, as a fallback
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const candidates = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidates);
      } catch (innerErr) {
        throw new Error(`Failed to parse response as JSON. Original response:\n${text}`);
      }
    }
    throw new Error(`Failed to locate valid JSON block in model response. Original response:\n${text}`);
  }
}

// Convert base64 data URL or file to pure base64 + MIME type
export function parseBase64DataUrl(dataUrl: string): { mimeType: string; base64Data: string } {
  const matches = dataUrl.match(/^data:([^;]+);base64,(.*)$/);
  if (!matches || matches.length !== 3) {
    // If it's already pure base64
    return { mimeType: 'image/png', base64Data: dataUrl };
  }
  return { mimeType: matches[1], base64Data: matches[2] };
}

// Stage A prompt
const STAGE_A_PROMPT = `You are a precision floor plan transcriber. You will be shown an image of a 2D architectural floor plan. Your ONLY job in this step is to extract every piece of measurement, labeling, and spatial data exactly as it appears on the drawing. Output JSON ONLY, no explanation or markdown.

CRITICAL RULE — ZERO OMISSION POLICY:
Every enclosed space bounded by walls MUST appear in your output, no matter how small or narrow. Do NOT skip, merge, or omit any space.
Passages, corridors, hallways, and lobbies are the most commonly missed spaces — treat them as mandatory extractions, not optional details.
If you are uncertain whether a narrow gap between walls is a passage or a wall joint, record it as a candidate_passage and flag it.

Read and extract ALL of the following:

1. SCALE: any scale bar, scale ratio (e.g. "1:100"), or stated scale text.
   If none is visible, set scale_found to false.

2. DIMENSION STRINGS: every numeric dimension/measurement label on the
   page, with its position (approximate pixel bounding box) and the wall
   or edge it most likely annotates. Record the exact text as printed
   (e.g. "4200", "4.2m", "13'-9\\\"") — do not convert units, just
   transcribe. Include dimensions on passages and corridors.

3. ENCLOSED SPACES CENSUS — do this before anything else:
   Scan the entire plan and count every distinct enclosed area bounded
   by wall lines, regardless of whether it has a label. Number them
   spatially (top-left to bottom-right). This count becomes your ground
   truth — your room_labels + passages_px combined MUST account for
   every one of these spaces by the end of extraction.
   Record the census as: "enclosed_space_count": N

4. ROOM LABELS: every room name/text label visible (e.g. "Bedroom 1",
   "Kitchen", "Lounge") with its approximate centre position and which
   enclosed space number it sits inside.
   Common passage labels to watch for: "Passage", "Corridor", "Hall",
   "Lobby", "Landing", "Circulation", "Ent", "P", "C", "H" — any of
   these MUST be extracted into passages_px, not room_labels.
   Unlabelled narrow spaces between rooms must also go into passages_px.

5. WALL LINES: every distinct wall line segment as pixel-coordinate
   start/end points, noting line thickness (thick_line: true for
   load-bearing/external walls). Include the short wall stubs that
   border passages — do not skip them assuming they are joints.

6. PASSAGES: scan specifically for:
   - Any pair of parallel wall lines closer together than ~1/8 of the
     plan's total width that form a linear channel between rooms
   - Any unlabelled enclosed space that connects two or more rooms
   - Any space labelled with passage/corridor/hall keywords (see step 4)
   - Stairwells, landings, and entrance lobbies
   Record each as a passage with its bounding pixel box and the IDs of
   the rooms it connects (nearest room labels on each side).

7. OPENINGS: every door swing arc or window symbol, with its approximate
   position, which wall it interrupts, and whether it opens into a room
   or into a passage.

8. ANNOTATIONS: any north arrow, title block, or floor/level label.

9. CONFIDENCE: for each extracted item, rate confidence as "high",
   "medium", or "low". Flag anything ambiguous in low_confidence_flags.

10. COMPLETENESS CHECK: before finalising, verify:
    - Count of (room_labels + passages_px) equals enclosed_space_count
    - If not, re-scan the plan for missed spaces and add them
    - List any discrepancy in completeness_warnings

Return JSON in exactly this schema:

{
  "scale_found": true,
  "scale_text": "1:100",
  "enclosed_space_count": 7,
  "dimension_strings": [
    {"id": "dim_1", "text": "4200", "near_wall_hint": "wall_1", "bbox_px": [120,80,180,95], "confidence": "high"}
  ],
  "room_labels": [
    {"id": "label_1", "text": "Bedroom 1", "enclosed_space_index": 1, "position_px": [200,150], "confidence": "high"}
  ],
  "passages_px": [
    {
      "id": "passage_1",
      "label": "Passage",
      "bbox_px": [310,80,360,220],
      "connects_room_ids": ["label_1", "label_2"],
      "confidence": "high",
      "is_labelled": true
    }
  ],
  "candidate_passages": [
    {
      "id": "candidate_1",
      "description": "Narrow gap between wall_3 and wall_7, ~18px wide",
      "bbox_px": [400,100,420,160],
      "confidence": "low"
    }
  ],
  "wall_lines_px": [
    {"id": "wall_1", "start_px": [100,80], "end_px": [400,80], "thick_line": false}
  ],
  "openings_px": [
    {"id": "door_1", "type": "door", "position_px": [250,80], "wall_id": "wall_1", "opens_into": "passage_1", "confidence": "medium"}
  ],
  "annotations": {"north_arrow": true, "title_block_text": "Ground Floor Plan", "scale_text": "1:100"},
  "low_confidence_flags": ["dim_3 partially cut off at image edge"],
  "completeness_warnings": []
}`;

// Stage B prompt
const STAGE_B_PROMPT = (stageAJson: string) => `You are a floor plan reconstruction engine. You will be given the structured extraction JSON from Stage A (pixel-coordinate geometry plus transcribed dimension text). Your job is to reconstruct accurate real-world 3D-ready geometry. Output JSON ONLY, no explanation or markdown.

Here is the Stage A JSON input:
${stageAJson}

Rules:
- Parse each dimension_strings text value into meters (handle "4200" as millimeters → 4.2m, "4.2m" directly, feet/inches strings by conversion). Use these parsed values as ground truth for wall lengths — they override pixel-distance estimates whenever a dimension is attached with high or medium confidence.
- Establish a single pixel-to-meter scale factor by cross-referencing at least two high-confidence dimension strings against their matching wall_lines_px length, then apply that factor to any wall without a direct dimension label. If scale_found was true in Stage A, sanity-check your derived factor against it.
- Snap nearly-axis-aligned walls to true right angles (most floor plans are rectilinear) but preserve genuinely angled walls if the line data clearly indicates one (e.g. bay windows, diagonal walls).
- Close room polygons using the reconciled wall geometry, and attach each room_label to its enclosing polygon. Also reconstruct polygons for any extracted passages (from passages_px or candidate_passages) as rooms with appropriate labels (e.g., "Passage", "Corridor", "Hallway") in the rooms array, ensuring no spaces are omitted from the final 3D geometry.
- Attach each opening to its nearest wall with a distance-from-wall-start in meters, using standard widths (door 0.9m, window 1.2m) only when no dimension is given for that specific opening.
- Default wall thickness to 0.1m for partition walls and 0.2m for any wall flagged thick_line in Stage A, unless a dimension overrides it.
- Default wall height to 2.7m unless a floor-to-ceiling dimension was extracted.
- Carry forward any low_confidence_flags from Stage A into a reconstruction_notes field so the app can warn the user which parts of the model are estimated rather than measured.

Return JSON in exactly this schema:

{
  "scale_meters_per_unit": 1.0,
  "rooms": [
    {
      "id": "room_1",
      "label": "Bedroom 1",
      "polygon": [[0,0],[4.2,0],[4.2,3.5],[0,3.5]]
    }
  ],
  "walls": [
    {
      "id": "wall_1",
      "start": [0,0],
      "end": [4.2,0],
      "thickness": 0.15,
      "height": 2.7,
      "source": "measured"
    }
  ],
  "openings": [
    {
      "id": "door_1",
      "wall_id": "wall_1",
      "type": "door",
      "distance_from_start": 1.2,
      "width": 0.9,
      "source": "measured"
    }
  ],
  "reconstruction_notes": ["wall_4 length estimated from pixel scale, no dimension label found"]
}`;

// --- Google Gemini Proxy Fetch Implementation ---
async function callGemini(
  apiKey: string,
  model: string,
  prompt: string,
  imageBase64?: string,
  imageMimeType?: string
): Promise<string> {
  const url = '/api/gemini-proxy';
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      prompt,
      imageBase64,
      imageMimeType,
      userApiKey: apiKey // Can be empty; backend will use process.env.GEMINI_API_KEY
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    let parsedErr;
    try {
      parsedErr = JSON.parse(errText);
    } catch {
      parsedErr = { error: { message: errText } };
    }
    throw new Error(parsedErr?.error?.message || `Gemini Proxy returned status ${response.status}`);
  }

  const resJson = await response.json();
  const text = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini API returned an empty response.');
  }
  return text;
}

// --- OpenRouter Direct Fetch Implementation ---
async function callOpenRouter(
  apiKey: string,
  model: string,
  prompt: string,
  imageBase64?: string,
  imageMimeType?: string
): Promise<string> {
  const url = 'https://openrouter.ai/api/v1/chat/completions';
  
  const content: any[] = [{ type: 'text', text: prompt }];
  if (imageBase64 && imageMimeType) {
    content.push({
      type: 'image_url',
      image_url: {
        url: `data:${imageMimeType};base64,${imageBase64}`
      }
    });
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://plan2cube.dev', // Required by some OpenRouter APIs
      'X-Title': 'Plan2Cube'
    },
    body: JSON.stringify({
      model: model,
      messages: [{ role: 'user', content }],
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    let parsedErr;
    try {
      parsedErr = JSON.parse(errText);
    } catch {
      parsedErr = { error: { message: errText } };
    }
    throw new Error(parsedErr?.error?.message || parsedErr?.description || `OpenRouter API returned status ${response.status}`);
  }

  const resJson = await response.json();
  const text = resJson.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('OpenRouter API returned an empty response.');
  }
  return text;
}

// --- Combined Stage A API Call ---
export async function executeStageA(
  settings: AppSettings,
  imageDataUrl: string
): Promise<StageAResult> {
  const { provider, apiKeys, geminiModel, openrouterModel } = settings;
  const { mimeType, base64Data } = parseBase64DataUrl(imageDataUrl);

  let responseText = '';

  if (provider === 'gemini') {
    const key = apiKeys.gemini;
    // Do not throw on empty key; let the server-side proxy handle the default server key
    responseText = await callGemini(key, geminiModel, STAGE_A_PROMPT, base64Data, mimeType);
  } else if (provider === 'openrouter') {
    const key = apiKeys.openrouter;
    if (!key) {
      throw new Error('OpenRouter API Key is missing. Please set it in the settings panel.');
    }
    responseText = await callOpenRouter(key, openrouterModel, STAGE_A_PROMPT, base64Data, mimeType);
  } else {
    throw new Error('Offline provider cannot make active API calls. Please select an offline demo or set an API key.');
  }

  return extractJsonFromText(responseText) as StageAResult;
}

// --- Combined Stage B API Call ---
export async function executeStageB(
  settings: AppSettings,
  stageAResult: StageAResult
): Promise<StageBResult> {
  const { provider, apiKeys, geminiModel, openrouterModel } = settings;
  const stageAJsonStr = JSON.stringify(stageAResult, null, 2);
  const prompt = STAGE_B_PROMPT(stageAJsonStr);

  let responseText = '';

  if (provider === 'gemini') {
    const key = apiKeys.gemini;
    // Do not throw on empty key; let the server-side proxy handle the default server key
    responseText = await callGemini(key, geminiModel, prompt);
  } else if (provider === 'openrouter') {
    const key = apiKeys.openrouter;
    if (!key) {
      throw new Error('OpenRouter API Key is missing. Please set it in the settings panel.');
    }
    responseText = await callOpenRouter(key, openrouterModel, prompt);
  } else {
    throw new Error('Offline provider cannot make active API calls. Please select an offline demo or set an API key.');
  }

  return extractJsonFromText(responseText) as StageBResult;
}
