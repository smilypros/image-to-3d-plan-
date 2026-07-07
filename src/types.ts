/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ProviderType = 'gemini' | 'openrouter' | 'offline';

export interface ApiKeys {
  gemini: string;
  openrouter: string;
}

export interface AppSettings {
  provider: ProviderType;
  geminiModel: string;
  openrouterModel: string;
  apiKeys: ApiKeys;
}

// Stage A response: Raw Extraction Data
export interface DimensionString {
  id: string;
  text: string;
  near_wall_hint: string;
  bbox_px?: number[]; // [x1, y1, x2, y2]
  confidence: 'high' | 'medium' | 'low';
}

export interface RoomLabel {
  id: string;
  text: string;
  enclosed_space_index?: number;
  position_px: [number, number]; // [x, y]
  confidence: 'high' | 'medium' | 'low';
}

export interface WallLinePx {
  id: string;
  start_px: [number, number]; // [x, y]
  end_px: [number, number]; // [x, y]
  thick_line: boolean;
}

export interface OpeningPx {
  id: string;
  type: 'door' | 'window';
  position_px: [number, number]; // [x, y]
  wall_id: string;
  opens_into?: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface PassagePx {
  id: string;
  label: string;
  bbox_px: number[]; // [x1, y1, x2, y2]
  connects_room_ids: string[];
  confidence: 'high' | 'medium' | 'low';
  is_labelled: boolean;
}

export interface CandidatePassage {
  id: string;
  description: string;
  bbox_px: number[]; // [x1, y1, x2, y2]
  confidence: 'high' | 'medium' | 'low';
}

export interface StageAResult {
  scale_found: boolean;
  scale_text?: string;
  enclosed_space_count?: number;
  dimension_strings: DimensionString[];
  room_labels: RoomLabel[];
  passages_px?: PassagePx[];
  candidate_passages?: CandidatePassage[];
  wall_lines_px: WallLinePx[];
  openings_px: OpeningPx[];
  annotations?: {
    north_arrow?: boolean;
    title_block_text?: string;
    scale_text?: string;
  };
  low_confidence_flags: string[];
  completeness_warnings?: string[];
}

// Stage B response: Reconstructed 3D-Ready Geometry
export interface Room3D {
  id: string;
  label: string;
  polygon: [number, number][]; // vertices in meters
}

export interface Wall3D {
  id: string;
  start: [number, number]; // in meters
  end: [number, number]; // in meters
  thickness: number; // in meters
  height: number; // in meters
  source: 'measured' | 'estimated';
}

export interface Opening3D {
  id: string;
  wall_id: string;
  type: 'door' | 'window';
  distance_from_start: number; // in meters along the wall
  width: number; // in meters
  source: 'measured' | 'estimated';
}

export interface StageBResult {
  scale_meters_per_unit: number;
  rooms: Room3D[];
  walls: Wall3D[];
  openings: Opening3D[];
  reconstruction_notes: string[];
}

export type PipelineStatus =
  | 'idle'
  | 'preprocessing'
  | 'stage_a_extracting'
  | 'stage_b_reconstructing'
  | 'ready'
  | 'error';
