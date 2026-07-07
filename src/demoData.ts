/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StageAResult, StageBResult } from './types';

export interface DemoPlan {
  id: string;
  name: string;
  description: string;
  imageRepresentation: string; // inline SVG string or base64 representation of drawing
  stageA: StageAResult;
  stageB: StageBResult;
}

export const DEMO_PLANS: DemoPlan[] = [
  {
    id: 'demo_1',
    name: 'Modern 2-Room Apartment',
    description: 'A professional CAD-style floor plan with a bedroom, living room, connecting doors, and large windows.',
    imageRepresentation: `
      <svg viewBox="0 0 400 300" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#fcfcf9; font-family: 'JetBrains Mono', monospace;">
        <!-- Grid -->
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0efe8" stroke-width="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        
        <!-- Outer walls -->
        <rect x="50" y="50" width="300" height="200" fill="none" stroke="#1e293b" stroke-width="6" rx="2" />
        <!-- Partition Wall -->
        <line x1="200" y1="50" x2="200" y2="250" stroke="#1e293b" stroke-width="4" />
        
        <!-- Door Swing 1 (Main Entrance at bottom) -->
        <path d="M 80 250 A 40 40 0 0 1 120 210" fill="none" stroke="#64748b" stroke-width="2" stroke-dasharray="3,3" />
        <line x1="80" y1="250" x2="80" y2="210" stroke="#1e293b" stroke-width="3" />
        <!-- Door cutout -->
        <line x1="80" y1="250" x2="120" y2="250" stroke="#fcfcf9" stroke-width="8" />

        <!-- Door Swing 2 (Internal connecting door) -->
        <path d="M 200 130 A 30 30 0 0 0 200 100" fill="none" stroke="#64748b" stroke-width="2" stroke-dasharray="3,3" />
        <line x1="200" y1="130" x2="170" y2="130" stroke="#1e293b" stroke-width="3" />
        <!-- Partition cutout -->
        <line x1="200" y1="100" x2="200" y2="130" stroke="#fcfcf9" stroke-width="6" />

        <!-- Windows -->
        <rect x="110" y="47" width="50" height="6" fill="#bae6fd" stroke="#1e293b" stroke-width="1.5" />
        <rect x="250" y="47" width="60" height="6" fill="#bae6fd" stroke="#1e293b" stroke-width="1.5" />
        <rect x="347" y="110" width="6" height="50" fill="#bae6fd" stroke="#1e293b" stroke-width="1.5" />

        <!-- Room Labels -->
        <text x="125" y="150" font-size="12" font-weight="600" fill="#1e293b" text-anchor="middle">Bedroom</text>
        <text x="125" y="165" font-size="10" fill="#64748b" text-anchor="middle">4.2m x 5.0m</text>
        
        <text x="275" y="150" font-size="12" font-weight="600" fill="#1e293b" text-anchor="middle">Living Room</text>
        <text x="275" y="165" font-size="10" fill="#64748b" text-anchor="middle">4.2m x 5.0m</text>

        <!-- Dimensions -->
        <g stroke="#0284c7" stroke-width="1">
          <!-- Width Dim Line -->
          <line x1="50" y1="30" x2="350" y2="30" />
          <line x1="50" y1="25" x2="50" y2="35" />
          <line x1="200" y1="25" x2="200" y2="35" />
          <line x1="350" y1="25" x2="350" y2="35" />
        </g>
        <rect x="110" y="20" width="30" height="15" fill="#fcfcf9" rx="2" />
        <text x="125" y="32" font-size="9" font-weight="bold" fill="#0284c7" text-anchor="middle">4.2m</text>
        <rect x="260" y="20" width="30" height="15" fill="#fcfcf9" rx="2" />
        <text x="275" y="32" font-size="9" font-weight="bold" fill="#0284c7" text-anchor="middle">4.2m</text>

        <g stroke="#0284c7" stroke-width="1">
          <!-- Height Dim Line -->
          <line x1="25" y1="50" x2="25" y2="250" />
          <line x1="20" y1="50" x2="30" y2="50" />
          <line x1="20" y1="250" x2="30" y2="250" />
        </g>
        <rect x="10" y="142" width="30" height="15" fill="#fcfcf9" rx="2" />
        <text x="25" y="153" font-size="9" font-weight="bold" fill="#0284c7" text-anchor="middle" transform="rotate(-90, 25, 150)">5.0m</text>

        <!-- Scale text -->
        <text x="340" y="285" font-size="9" fill="#94a3b8" text-anchor="end">SCALE 1:100</text>
      </svg>
    `,
    stageA: {
      scale_found: true,
      scale_text: '1:100',
      dimension_strings: [
        { id: 'dim_1', text: '4.2m', near_wall_hint: 'wall_north_left', bbox_px: [110, 20, 140, 35], confidence: 'high' },
        { id: 'dim_2', text: '4.2m', near_wall_hint: 'wall_north_right', bbox_px: [260, 20, 290, 35], confidence: 'high' },
        { id: 'dim_3', text: '5.0m', near_wall_hint: 'wall_west', bbox_px: [10, 142, 40, 157], confidence: 'high' }
      ],
      room_labels: [
        { id: 'label_1', text: 'Bedroom', position_px: [125, 150], confidence: 'high' },
        { id: 'label_2', text: 'Living Room', position_px: [275, 150], confidence: 'high' }
      ],
      wall_lines_px: [
        { id: 'wall_north_left', start_px: [50, 50], end_px: [200, 50], thick_line: true },
        { id: 'wall_north_right', start_px: [200, 50], end_px: [350, 50], thick_line: true },
        { id: 'wall_east', start_px: [350, 50], end_px: [350, 250], thick_line: true },
        { id: 'wall_south_right', start_px: [200, 250], end_px: [350, 250], thick_line: true },
        { id: 'wall_south_left', start_px: [50, 250], end_px: [200, 250], thick_line: true },
        { id: 'wall_west', start_px: [50, 50], end_px: [50, 250], thick_line: true },
        { id: 'wall_divider', start_px: [200, 50], end_px: [200, 250], thick_line: false }
      ],
      openings_px: [
        { id: 'door_main', type: 'door', position_px: [100, 250], wall_id: 'wall_south_left', confidence: 'high' },
        { id: 'door_inter', type: 'door', position_px: [200, 115], wall_id: 'wall_divider', confidence: 'high' },
        { id: 'window_bed', type: 'window', position_px: [135, 50], wall_id: 'wall_north_left', confidence: 'high' },
        { id: 'window_living_n', type: 'window', position_px: [280, 50], wall_id: 'wall_north_right', confidence: 'high' },
        { id: 'window_living_e', type: 'window', position_px: [350, 135], wall_id: 'wall_east', confidence: 'high' }
      ],
      annotations: {
        north_arrow: true,
        title_block_text: 'Ground Floor Plan',
        scale_text: '1:100'
      },
      low_confidence_flags: []
    },
    stageB: {
      scale_meters_per_unit: 0.028, // derived scale factor
      rooms: [
        {
          id: 'room_bedroom',
          label: 'Bedroom',
          polygon: [[0, 0], [4.2, 0], [4.2, 5.0], [0, 5.0]]
        },
        {
          id: 'room_living',
          label: 'Living Room',
          polygon: [[4.2, 0], [8.4, 0], [8.4, 5.0], [4.2, 5.0]]
        }
      ],
      walls: [
        // Outer walls (aligned, snapped)
        { id: 'wall_north_left', start: [0, 5.0], end: [4.2, 5.0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_north_right', start: [4.2, 5.0], end: [8.4, 5.0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_east', start: [8.4, 5.0], end: [8.4, 0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_south_right', start: [8.4, 0], end: [4.2, 0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_south_left', start: [4.2, 0], end: [0, 0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_west', start: [0, 0], end: [0, 5.0], thickness: 0.2, height: 2.7, source: 'measured' },
        // Partition wall
        { id: 'wall_divider', start: [4.2, 5.0], end: [4.2, 0], thickness: 0.1, height: 2.7, source: 'estimated' }
      ],
      openings: [
        { id: 'door_main', wall_id: 'wall_south_left', type: 'door', distance_from_start: 1.4, width: 0.9, source: 'measured' },
        { id: 'door_inter', wall_id: 'wall_divider', type: 'door', distance_from_start: 1.4, width: 0.9, source: 'measured' },
        { id: 'window_bed', wall_id: 'wall_north_left', type: 'window', distance_from_start: 2.1, width: 1.4, source: 'measured' },
        { id: 'window_living_n', wall_id: 'wall_north_right', type: 'window', distance_from_start: 2.1, width: 1.6, source: 'measured' },
        { id: 'window_living_e', wall_id: 'wall_east', type: 'window', distance_from_start: 2.5, width: 1.2, source: 'measured' }
      ],
      reconstruction_notes: [
        'Wall divider length matches room height of 5.0m perfectly.',
        'Derived pixel-to-meter scale factor of 0.028 matches stated drawing dimension scale 1:100.'
      ]
    }
  },
  {
    id: 'demo_2',
    name: 'Rustic Hand-Drawn Sketch',
    description: 'A rough, slightly skewed hand-drawn sketch of an L-shaped cabin. Demonstrates the right-angle auto-snapping capability of the Stage B AI.',
    imageRepresentation: `
      <svg viewBox="0 0 400 300" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#fdfcf7; font-family: 'JetBrains Mono', monospace;">
        <!-- Paper background texture -->
        <rect width="100%" height="100%" fill="#fbfaf3" />
        
        <!-- Slightly skewed hand-drawn sketch lines -->
        <!-- Outer L-shape boundary, drawn with multiple stroke paths to simulate pencil lines -->
        <!-- Top Horizontal (length 6.0m) -->
        <path d="M 62 61 Q 180 58 298 62" fill="none" stroke="#2c2c2a" stroke-width="3.5" stroke-linecap="round" />
        <path d="M 58 63 Q 185 59 301 60" fill="none" stroke="#4a4944" stroke-width="1" stroke-linecap="round" />
        
        <!-- Right top-to-bottom segment (length 3.0m) -->
        <path d="M 299 61 Q 303 125 301 179" fill="none" stroke="#2c2c2a" stroke-width="3" stroke-linecap="round" />
        
        <!-- Middle horizontal inward (length 3.0m) -->
        <path d="M 300 179 Q 240 181 182 178" fill="none" stroke="#2c2c2a" stroke-width="3.2" stroke-linecap="round" />
        
        <!-- Lower vertical segment (length 3.0m) -->
        <path d="M 181 178 Q 179 215 183 241" fill="none" stroke="#2c2c2a" stroke-width="3" stroke-linecap="round" />
        
        <!-- Bottom horizontal (length 3.0m) -->
        <path d="M 183 241 Q 120 238 60 242" fill="none" stroke="#2c2c2a" stroke-width="3.5" stroke-linecap="round" />
        
        <!-- Left vertical (length 6.0m) -->
        <path d="M 61 242 Q 58 150 61 62" fill="none" stroke="#2c2c2a" stroke-width="3.5" stroke-linecap="round" />

        <!-- Sketched Room Divider (separating Bedroom and Living Space) -->
        <path d="M 181 61 Q 182 120 181 178" fill="none" stroke="#374151" stroke-width="2.5" />

        <!-- Swung door symbol inside bedroom divider, sketched -->
        <path d="M 181 90 Q 150 90 150 115" fill="none" stroke="#4b5563" stroke-width="1.5" stroke-dasharray="2,2" />
        <line x1="181" y1="115" x2="150" y2="115" stroke="#2c2c2a" stroke-width="2" />
        <!-- Cutout in divider -->
        <line x1="181" y1="90" x2="181" y2="115" stroke="#fbfaf3" stroke-width="5" />

        <!-- Sketched Main Door (Entrance) -->
        <path d="M 120 240 A 30 30 0 0 1 90 210" fill="none" stroke="#4b5563" stroke-width="1.5" stroke-dasharray="2,2" />
        <line x1="120" y1="240" x2="120" y2="210" stroke="#2c2c2a" stroke-width="2" />
        <line x1="90" y1="241" x2="120" y2="241" stroke="#fbfaf3" stroke-width="6" />

        <!-- Windows -->
        <rect x="100" y="58" width="35" height="5" fill="#e0f2fe" stroke="#2c2c2a" stroke-width="1.5" transform="rotate(1, 117, 60)" />
        <rect x="230" y="58" width="40" height="5" fill="#e0f2fe" stroke="#2c2c2a" stroke-width="1.5" transform="rotate(-1, 250, 60)" />
        <rect x="58" y="110" width="5" height="40" fill="#e0f2fe" stroke="#2c2c2a" stroke-width="1.5" />

        <!-- Room Names with handwritten feel (font-family fallback) -->
        <text x="120" y="140" font-size="13" font-style="italic" fill="#2c2c2a" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif">Bed</text>
        <text x="240" y="125" font-size="13" font-style="italic" fill="#2c2c2a" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif">Cabin Lounge</text>
        
        <!-- Scrawled Dimensions -->
        <text x="180" y="42" font-size="10" font-weight="600" fill="#9a3412" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif">~ 6.0 m</text>
        <path d="M 62 45 Q 180 43 298 45" fill="none" stroke="#9a3412" stroke-width="1" />
        
        <text x="335" y="120" font-size="10" font-weight="600" fill="#9a3412" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" transform="rotate(90, 335, 120)">3.0m</text>
        <text x="40" y="150" font-size="10" font-weight="600" fill="#9a3412" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" transform="rotate(-90, 40, 150)">~ 6.0 m</text>

        <text x="110" y="275" font-size="9" fill="#78716c" text-anchor="middle">"rough Cabin concept sketch"</text>
      </svg>
    `,
    stageA: {
      scale_found: false,
      scale_text: 'Estimated',
      dimension_strings: [
        { id: 'dim_top', text: '6.0 m', near_wall_hint: 'wall_top', bbox_px: [160, 30, 200, 45], confidence: 'medium' },
        { id: 'dim_side', text: '3.0m', near_wall_hint: 'wall_right_top', bbox_px: [320, 110, 350, 130], confidence: 'medium' },
        { id: 'dim_left', text: '6.0 m', near_wall_hint: 'wall_left', bbox_px: [20, 135, 50, 165], confidence: 'medium' }
      ],
      room_labels: [
        { id: 'label_bed', text: 'Bed', position_px: [120, 140], confidence: 'high' },
        { id: 'label_lounge', text: 'Cabin Lounge', position_px: [240, 125], confidence: 'medium' }
      ],
      wall_lines_px: [
        // Skewed coordinate entries simulating hand drawing
        { id: 'wall_top', start_px: [62, 61], end_px: [298, 62], thick_line: true },
        { id: 'wall_right_top', start_px: [298, 62], end_px: [301, 179], thick_line: true },
        { id: 'wall_mid_in', start_px: [301, 179], end_px: [182, 178], thick_line: true },
        { id: 'wall_lower_v', start_px: [182, 178], end_px: [183, 241], thick_line: true },
        { id: 'wall_bottom', start_px: [183, 241], end_px: [60, 242], thick_line: true },
        { id: 'wall_left', start_px: [60, 242], end_px: [62, 61], thick_line: true },
        { id: 'wall_divider', start_px: [181, 61], end_px: [181, 178], thick_line: false }
      ],
      openings_px: [
        { id: 'door_main', type: 'door', position_px: [105, 241], wall_id: 'wall_bottom', confidence: 'medium' },
        { id: 'door_bed', type: 'door', position_px: [181, 102], wall_id: 'wall_divider', confidence: 'medium' },
        { id: 'win_bed', type: 'window', position_px: [117, 61], wall_id: 'wall_top', confidence: 'high' },
        { id: 'win_lounge_n', type: 'window', position_px: [250, 62], wall_id: 'wall_top', confidence: 'high' },
        { id: 'win_bed_w', type: 'window', position_px: [61, 130], wall_id: 'wall_left', confidence: 'medium' }
      ],
      annotations: {
        north_arrow: false,
        title_block_text: 'Rough Cabin Concept'
      },
      low_confidence_flags: [
        'Slightly skewed lines indicating hand-drawn sketch',
        'Wall length for wall_mid_in missing direct dimension, requires estimation'
      ]
    },
    stageB: {
      scale_meters_per_unit: 0.0254, // derived scale factor
      rooms: [
        {
          id: 'room_bed',
          label: 'Bed',
          polygon: [[0, 0], [3.0, 0], [3.0, 6.0], [0, 6.0]]
        },
        {
          id: 'room_lounge',
          label: 'Cabin Lounge',
          polygon: [[3.0, 3.0], [6.0, 3.0], [6.0, 6.0], [3.0, 6.0]]
        }
      ],
      walls: [
        // snapped to standard axis alignments
        { id: 'wall_top_left', start: [0, 6.0], end: [3.0, 6.0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_top_right', start: [3.0, 6.0], end: [6.0, 6.0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_right_top', start: [6.0, 6.0], end: [6.0, 3.0], thickness: 0.2, height: 2.7, source: 'measured' },
        { id: 'wall_mid_in', start: [6.0, 3.0], end: [3.0, 3.0], thickness: 0.2, height: 2.7, source: 'estimated' },
        { id: 'wall_lower_v', start: [3.0, 3.0], end: [3.0, 0], thickness: 0.2, height: 2.7, source: 'estimated' },
        { id: 'wall_bottom', start: [3.0, 0], end: [0, 0], thickness: 0.2, height: 2.7, source: 'estimated' },
        { id: 'wall_left', start: [0, 0], end: [0, 6.0], thickness: 0.2, height: 2.7, source: 'measured' },
        // Partition wall
        { id: 'wall_divider', start: [3.0, 6.0], end: [3.0, 3.0], thickness: 0.1, height: 2.7, source: 'estimated' }
      ],
      openings: [
        { id: 'door_main', wall_id: 'wall_bottom', type: 'door', distance_from_start: 1.8, width: 0.9, source: 'estimated' },
        { id: 'door_bed', wall_id: 'wall_divider', type: 'door', distance_from_start: 1.0, width: 0.8, source: 'estimated' },
        { id: 'win_bed', wall_id: 'wall_top_left', type: 'window', distance_from_start: 1.4, width: 1.0, source: 'estimated' },
        { id: 'win_lounge_n', wall_id: 'wall_top_right', type: 'window', distance_from_start: 1.5, width: 1.2, source: 'estimated' },
        { id: 'win_bed_w', wall_id: 'wall_left', type: 'window', distance_from_start: 3.5, width: 1.0, source: 'estimated' }
      ],
      reconstruction_notes: [
        'Snapped skewed hand-drawn coordinates (skew < 4 degrees) to perfect orthogonal grid lines.',
        'Estimated lower segments (3.0m) to close the L-shaped outer perimeter perfectly.',
        'Assigned default window width 1.0m and door width 0.9m where no dimension string was visible.'
      ]
    }
  }
];
