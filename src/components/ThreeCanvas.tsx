/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { StageBResult } from '../types';
import { Eye, Layers, Settings2, Download, Maximize2, HelpCircle } from 'lucide-react';

interface ThreeCanvasProps {
  data: StageBResult;
  fileName?: string;
}

// Helper to create sharp canvas text texture for floating area label
function createTextTexture(text: string, subtext: string): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background container
    ctx.fillStyle = 'rgba(21, 22, 25, 0.9)'; // Industrial dark gray
    ctx.strokeStyle = '#38BDF8'; // Cyber cyan
    ctx.lineWidth = 6;
    
    const x = 15;
    const y = 15;
    const w = canvas.width - 30;
    const h = canvas.height - 30;
    const r = 24;
    
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Title/Room Name (White)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 36px "JetBrains Mono", "Inter", monospace';
    ctx.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2 - 25);
    
    // Subtext/Area (Cyan)
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 32px "JetBrains Mono", "Inter", monospace';
    ctx.fillText(subtext, canvas.width / 2, canvas.height / 2 + 35);
  }
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

// Calculate the floor area of a 2D polygon in square meters
function calculatePolygonArea(vertices: [number, number][]): number {
  let area = 0;
  const n = vertices.length;
  if (n < 3) return 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = vertices[i];
    const [x2, y2] = vertices[(i + 1) % n];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

// Calculate centroid center of a 2D polygon
function getPolygonCentroid(vertices: [number, number][]): [number, number] {
  if (vertices.length === 0) return [0, 0];
  let sumX = 0;
  let sumY = 0;
  vertices.forEach(([x, y]) => {
    sumX += x;
    sumY += y;
  });
  return [sumX / vertices.length, sumY / vertices.length];
}

export default function ThreeCanvas({ data, fileName = 'plan2cube_model' }: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  // Nudge / Live controls state
  const [wallHeight, setWallHeight] = useState<number>(2.7);
  const [wallThickness, setWallThickness] = useState<number>(0.15);
  const [showCeiling, setShowCeiling] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showRoomAreas, setShowRoomAreas] = useState<boolean>(true);
  
  // Scene-wide references for exporters and animation
  const sceneRef = useRef<THREE.Scene | null>(null);
  const activeObjectsGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Synchronize height and thickness sliders with Stage B default values when loaded
  useEffect(() => {
    if (data.walls.length > 0) {
      // average height and thickness
      const h = data.walls[0].height || 2.7;
      const t = data.walls[0].thickness || 0.15;
      setWallHeight(h);
      setWallThickness(t);
    }
  }, [data]);

  // Handle Three.js setup and rebuild geometry on dependency changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Initialize Scene, Camera, Renderer
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0F0F11'); // Dark space charcoal backdrop
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    cameraRef.current = camera;
    camera.position.set(10, 12, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    rendererRef.current = renderer;

    // Remove existing canvases and mount the new one
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 2. Add Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.01; // Don't orbit below ground
    controlsRef.current = controls;

    // 3. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.9);
    mainLight.position.set(15, 25, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.bias = -0.0005;
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.4); // Cool cyan fill bounce
    fillLight.position.set(-15, 15, -10);
    scene.add(fillLight);

    // 4. Ground & Grid Helpers
    if (showGrid) {
      const gridHelper = new THREE.GridHelper(50, 50, '#38BDF8', '#2A2B2F');
      gridHelper.position.y = -0.01; // Slightly below floor
      scene.add(gridHelper);
    }

    // 5. Build Architectural Elements Procedurally
    const buildGroup = new THREE.Group();
    scene.add(buildGroup);
    activeObjectsGroupRef.current = buildGroup;

    // Materials
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748B, // Metallic slate gray walls
      roughness: 0.4,
      metalness: 0.3,
      side: THREE.DoubleSide
    });

    const roomFloorMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x1E2024, roughness: 0.8, metalness: 0.3 }), // Dark carbon tile
      new THREE.MeshStandardMaterial({ color: 0x24272D, roughness: 0.8, metalness: 0.2 }), // Cool structural steel
      new THREE.MeshStandardMaterial({ color: 0x2B2F36, roughness: 0.8, metalness: 0.1 }), // Warm industrial gray
      new THREE.MeshStandardMaterial({ color: 0x1A1C1E, roughness: 0.8, metalness: 0.4 })  // Heavy composite metal
    ];

    const doorHeaderMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.5,
      metalness: 0.2
    });

    // --- PROCEDURAL ROOM FLOORS ---
    data.rooms.forEach((room, idx) => {
      if (room.polygon.length < 3) return;

      const shape = new THREE.Shape();
      const points = room.polygon;
      
      // Map 2D coordinate [x, y] to 3D XZ coordinates
      // Since Three.js coordinate is XZ, map 2D point [x, y] to Shape [x, z]
      shape.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        shape.lineTo(points[i][0], points[i][1]);
      }
      shape.closePath();

      // Floor Geometry
      const floorGeo = new THREE.ShapeGeometry(shape);
      const floorMat = roomFloorMaterials[idx % roomFloorMaterials.length];
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2; // Flat on XZ
      floorMesh.receiveShadow = true;
      buildGroup.add(floorMesh);

      // Floor boundary lines for architect look
      const lineGeo = new THREE.BufferGeometry().setFromPoints(
        points.map(p => new THREE.Vector3(p[0], 0.005, p[1]))
      );
      // Close the loop for outline
      const linePoints = points.map(p => new THREE.Vector3(p[0], 0.005, p[1]));
      if (linePoints.length > 0) linePoints.push(linePoints[0].clone());
      const closedLineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);

      const floorLine = new THREE.Line(
        closedLineGeo,
        new THREE.LineBasicMaterial({ color: 0x38BDF8, linewidth: 2 })
      );
      buildGroup.add(floorLine);

      // Optional Ceiling plane
      if (showCeiling) {
        const ceilingMesh = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({
          color: 0x111215,
          roughness: 0.9,
          side: THREE.DoubleSide
        }));
        ceilingMesh.rotation.x = -Math.PI / 2;
        ceilingMesh.position.y = wallHeight;
        ceilingMesh.castShadow = true;
        buildGroup.add(ceilingMesh);
      }

      // Optional Floating Floor Area Label Sprite
      if (showRoomAreas) {
        const area = calculatePolygonArea(points);
        const [cx, cy] = getPolygonCentroid(points);
        
        const labelText = room.label || `Room ${idx + 1}`;
        const areaText = `${area.toFixed(1)} m²`;
        
        const labelTexture = createTextTexture(labelText, areaText);
        const spriteMaterial = new THREE.SpriteMaterial({
          map: labelTexture,
          transparent: true,
          depthTest: true,
          depthWrite: false
        });
        const labelSprite = new THREE.Sprite(spriteMaterial);
        
        // Size of sprite in meters: 2.2m x 1.1m (matches 512x256 aspect ratio)
        labelSprite.scale.set(2.2, 1.1, 1);
        
        // Float the label slightly above the floor
        labelSprite.position.set(cx, 0.4, cy);
        
        buildGroup.add(labelSprite);
      }
    });

    // --- PROCEDURAL WALL SEGMENTS (WITH OPENINGS) ---
    data.walls.forEach((wall) => {
      const p1 = new THREE.Vector2(wall.start[0], wall.start[1]);
      const p2 = new THREE.Vector2(wall.end[0], wall.end[1]);
      
      const wallVec = new THREE.Vector2().subVectors(p2, p1);
      const wallLen = wallVec.length();
      if (wallLen < 0.01) return;

      const angle = Math.atan2(wallVec.y, wallVec.x);
      const thickness = wallThickness; // slider value overrides

      // Find openings belonging to this wall
      const wallOpenings = data.openings
        .filter(op => op.wall_id === wall.id)
        .sort((a, b) => a.distance_from_start - b.distance_from_start);

      // We partition the wall from distance s = 0 to s = wallLen
      const segments: { sStart: number; sEnd: number; type: 'solid' | 'door' | 'window'; width: number }[] = [];
      let currentS = 0;

      wallOpenings.forEach((op) => {
        // Clamp opening start and end within wall length boundaries
        const opStart = Math.max(0, Math.min(wallLen, op.distance_from_start));
        const opEnd = Math.max(0, Math.min(wallLen, op.distance_from_start + op.width));

        if (opStart > currentS) {
          segments.push({ sStart: currentS, sEnd: opStart, type: 'solid', width: opStart - currentS });
        }
        segments.push({ sStart: opStart, sEnd: opEnd, type: op.type, width: op.width });
        currentS = opEnd;
      });

      if (currentS < wallLen) {
        segments.push({ sStart: currentS, sEnd: wallLen, type: 'solid', width: wallLen - currentS });
      }

      // Render each sub-segment
      segments.forEach((seg) => {
        const segLen = seg.sEnd - seg.sStart;
        if (segLen < 0.005) return; // Skip tiny segments

        // Calculate center of this segment along the 2D wall path
        const midS = seg.sStart + segLen / 2;
        const ratio = midS / wallLen;
        const cx = p1.x + (p2.x - p1.x) * ratio;
        const cz = p1.y + (p2.y - p1.y) * ratio;

        if (seg.type === 'solid') {
          // A standard full solid box
          const wallGeo = new THREE.BoxGeometry(segLen, wallHeight, thickness);
          const mesh = new THREE.Mesh(wallGeo, wallMaterial);
          
          mesh.position.set(cx, wallHeight / 2, cz);
          mesh.rotation.y = -angle; // Convert to Three.js orientation
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          buildGroup.add(mesh);
        } else if (seg.type === 'door') {
          // Door has an open walking gap of height ~2.0m, and a solid header above it
          const doorHeight = 2.0;
          const headerHeight = Math.max(0, wallHeight - doorHeight);

          if (headerHeight > 0.01) {
            // Header box positioned above the door opening
            const headerGeo = new THREE.BoxGeometry(segLen, headerHeight, thickness);
            const headerMesh = new THREE.Mesh(headerGeo, doorHeaderMaterial);
            
            const headerY = doorHeight + headerHeight / 2;
            headerMesh.position.set(cx, headerY, cz);
            headerMesh.rotation.y = -angle;
            headerMesh.castShadow = true;
            headerMesh.receiveShadow = true;
            buildGroup.add(headerMesh);
          }
        } else if (seg.type === 'window') {
          // Window has a sill (lower wall) and a header (upper wall), leaving a gap in the center
          const sillHeight = 0.9;
          const windowGapHeight = 1.1; // Window height
          const headerHeight = Math.max(0, wallHeight - (sillHeight + windowGapHeight));

          // 1. Sill (bottom part)
          if (sillHeight > 0.01) {
            const sillGeo = new THREE.BoxGeometry(segLen, sillHeight, thickness);
            const sillMesh = new THREE.Mesh(sillGeo, wallMaterial);
            sillMesh.position.set(cx, sillHeight / 2, cz);
            sillMesh.rotation.y = -angle;
            sillMesh.castShadow = true;
            sillMesh.receiveShadow = true;
            buildGroup.add(sillMesh);
          }

          // 2. Header (top part)
          if (headerHeight > 0.01) {
            const headerGeo = new THREE.BoxGeometry(segLen, headerHeight, thickness);
            const headerMesh = new THREE.Mesh(headerGeo, doorHeaderMaterial);
            
            const headerY = wallHeight - headerHeight / 2;
            headerMesh.position.set(cx, headerY, cz);
            headerMesh.rotation.y = -angle;
            headerMesh.castShadow = true;
            headerMesh.receiveShadow = true;
            buildGroup.add(headerMesh);
          }
        }
      });
    });

    // 6. AUTO-FRAME CAMERA
    // Calculate bounding sphere of all generated meshes to position the camera cleanly
    const box = new THREE.Box3().setFromObject(buildGroup);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    
    // Set orbit target to center of building
    controls.target.copy(center);
    
    const maxDim = Math.max(size.x, size.z);
    if (maxDim > 0) {
      // Position camera at comfortable elevation looking down
      camera.position.set(
        center.x + maxDim * 1.1,
        center.y + maxDim * 1.3,
        center.z + maxDim * 1.1
      );
    }
    controls.update();

    // 7. Animation/Render Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 8. Responsive Resize Observer
    let resizeFrameId: number | null = null;
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => {
      if (resizeFrameId) cancelAnimationFrame(resizeFrameId);
      resizeFrameId = requestAnimationFrame(() => handleResize());
    });
    resizeObserver.observe(container);

    // Cleanup on unmount/rebuild
    return () => {
      cancelAnimationFrame(animationFrameId);
      if (resizeFrameId) cancelAnimationFrame(resizeFrameId);
      resizeObserver.disconnect();
      if (controls) controls.dispose();
      if (renderer) renderer.dispose();
      
      // Traverse and dispose geometries and materials
      buildGroup.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry) object.geometry.dispose();
          if (Array.isArray(object.material)) {
            object.material.forEach(m => m.dispose());
          } else {
            object.material.dispose();
          }
        } else if (object instanceof THREE.Sprite) {
          if (object.material) {
            if (object.material.map) object.material.map.dispose();
            object.material.dispose();
          }
        }
      });
    };
  }, [data, wallHeight, wallThickness, showCeiling, showGrid, showRoomAreas]);

  // --- MODEL EXPORTERS ---
  const handleExportGLB = () => {
    const scene = sceneRef.current;
    const activeGroup = activeObjectsGroupRef.current;
    if (!scene || !activeGroup) return;

    const exporter = new GLTFExporter();
    exporter.parse(
      activeGroup,
      (gltf) => {
        const output = gltf as ArrayBuffer;
        const blob = new Blob([output], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileName.toLowerCase().replace(/\s+/g, '_')}_3d.glb`;
        link.click();
        URL.revokeObjectURL(url);
      },
      (error) => {
        console.error('An error occurred during GLTF export', error);
        alert('Export failed. Check the console for logs.');
      },
      { binary: true }
    );
  };

  const handleExportOBJ = () => {
    const activeGroup = activeObjectsGroupRef.current;
    if (!activeGroup) return;

    const exporter = new OBJExporter();
    const result = exporter.parse(activeGroup);
    const blob = new Blob([result], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName.toLowerCase().replace(/\s+/g, '_')}_3d.obj`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="three_canvas_wrapper" className="flex flex-col h-full bg-[#111215] border border-[#2A2B2F] rounded-lg overflow-hidden relative shadow-lg">
      
      {/* Top action bar */}
      <div className="bg-[#1D1E22] border-b border-[#2A2B2F] px-4 py-3 flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#38BDF8]/10 text-[#38BDF8] rounded border border-[#38BDF8]/20">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Plan2Cube 3D Sandbox</h4>
            <p className="text-[9px] text-[#8E9299] font-mono uppercase tracking-tight">Procedural mesh construction complete</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportGLB}
            className="flex items-center gap-1.5 bg-[#38BDF8] text-black hover:bg-[#0EA5E9] active:bg-[#0284c7] px-3.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors shadow-md"
          >
            <Download className="w-3.5 h-3.5 text-black" /> Export GLB (Blender)
          </button>
          <button
            onClick={handleExportOBJ}
            className="flex items-center gap-1.5 border border-[#2A2B2F] text-[#8E9299] hover:bg-[#2A2B2F] hover:text-white px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
          >
            Export OBJ
          </button>
        </div>
      </div>

      {/* Main 3D Container & Controls overlay */}
      <div className="flex-1 flex flex-col md:flex-row relative min-h-[400px]">
        {/* Three.js viewport */}
        <div ref={containerRef} className="flex-1 h-full w-full relative" />

        {/* Floating instruction overlay */}
        <div className="absolute top-3 left-3 bg-[#151619]/95 backdrop-blur-xs border border-[#2A2B2F] p-2.5 rounded shadow-lg pointer-events-none text-[9px] text-[#8E9299] font-mono space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-white uppercase text-[9px] tracking-wider mb-1">
            <Eye className="w-3.5 h-3.5 text-[#38BDF8]" /> Camera Bindings
          </div>
          <div>• Left Click + Drag: Rotate</div>
          <div>• Right Click + Drag: Pan</div>
          <div>• Scroll: Zoom / Scale</div>
        </div>

        {/* Live parameter tweaking sidebar */}
        <div className="w-full md:w-64 bg-[#151619] border-t md:border-t-0 md:border-l border-[#2A2B2F] p-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#2A2B2F] pb-2">
              <Settings2 className="w-4 h-4 text-[#38BDF8]" />
              <h5 className="text-[10px] font-bold text-white uppercase tracking-widest">Mesh Modifiers</h5>
            </div>

            {/* Sliders */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] font-mono text-[#8E9299] uppercase tracking-wide mb-1">
                  <span>Wall Height</span>
                  <span className="font-bold text-white">{wallHeight.toFixed(1)}m</span>
                </div>
                <input
                  type="range"
                  min="1.5"
                  max="4.5"
                  step="0.1"
                  value={wallHeight}
                  onChange={(e) => setWallHeight(Number(e.target.value))}
                  className="w-full h-1 bg-[#2A2B2F] rounded appearance-none cursor-pointer accent-[#38BDF8]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono text-[#8E9299] uppercase tracking-wide mb-1">
                  <span>Wall Thickness</span>
                  <span className="font-bold text-white">{(wallThickness * 100).toFixed(0)}cm</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.4"
                  step="0.01"
                  value={wallThickness}
                  onChange={(e) => setWallThickness(Number(e.target.value))}
                  className="w-full h-1 bg-[#2A2B2F] rounded appearance-none cursor-pointer accent-[#38BDF8]"
                />
              </div>

              {/* Toggles */}
              <div className="space-y-2.5 pt-2 border-t border-[#2A2B2F]">
                <label className="flex items-center gap-2 text-[11px] font-mono text-[#8E9299] uppercase tracking-wide cursor-pointer hover:text-white select-none">
                  <input
                    type="checkbox"
                    checked={showCeiling}
                    onChange={(e) => setShowCeiling(e.target.checked)}
                    className="rounded border-[#2A2B2F] text-[#38BDF8] focus:ring-0 bg-[#0F0F11] h-3.5 w-3.5"
                  />
                  <span>Construct Ceilings</span>
                </label>

                <label className="flex items-center gap-2 text-[11px] font-mono text-[#8E9299] uppercase tracking-wide cursor-pointer hover:text-white select-none">
                  <input
                    type="checkbox"
                    checked={showGrid}
                    onChange={(e) => setShowGrid(e.target.checked)}
                    className="rounded border-[#2A2B2F] text-[#38BDF8] focus:ring-0 bg-[#0F0F11] h-3.5 w-3.5"
                  />
                  <span>Show Grid Helper</span>
                </label>

                <label className="flex items-center gap-2 text-[11px] font-mono text-[#8E9299] uppercase tracking-wide cursor-pointer hover:text-white select-none">
                  <input
                    type="checkbox"
                    checked={showRoomAreas}
                    onChange={(e) => setShowRoomAreas(e.target.checked)}
                    className="rounded border-[#2A2B2F] text-[#38BDF8] focus:ring-0 bg-[#0F0F11] h-3.5 w-3.5"
                  />
                  <span>Display Room Areas</span>
                </label>
              </div>
            </div>
          </div>

          {/* Model Statistics */}
          <div className="bg-[#0a0a0b] border border-[#2A2B2F] rounded p-3 mt-6">
            <h6 className="text-[9px] font-bold text-white uppercase tracking-widest mb-2 border-b border-[#2A2B2F] pb-1">Model Statistics</h6>
            <div className="grid grid-cols-2 gap-2 font-mono text-[9px] text-[#8E9299] uppercase tracking-tight">
              <div>Rooms:</div>
              <div className="text-right font-bold text-white">{data.rooms.length}</div>
              <div>Wall Segments:</div>
              <div className="text-right font-bold text-white">{data.walls.length}</div>
              <div>Openings:</div>
              <div className="text-right font-bold text-white">{data.openings.length}</div>
              <div>Scale (m/px):</div>
              <div className="text-right font-bold text-[#38BDF8]">{data.scale_meters_per_unit.toFixed(4)}</div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
