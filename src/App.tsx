/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AppSettings, PipelineStatus, StageAResult, StageBResult } from './types';
import { DEMO_PLANS, DemoPlan } from './demoData';
import { executeStageA, executeStageB } from './aiService';
import UploadSection from './components/UploadSection';
import ThreeCanvas from './components/ThreeCanvas';
import SettingsPanel from './components/SettingsPanel';
import {
  Sparkles,
  Info,
  Layers,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  AlertTriangle,
  Play,
  Settings,
  HelpCircle,
  FileText,
  Boxes
} from 'lucide-react';

const DEFAULT_SETTINGS: AppSettings = {
  provider: 'offline',
  geminiModel: 'gemini-2.5-flash',
  openrouterModel: 'meta-llama/llama-3.2-11b-vision-instruct:free',
  apiKeys: {
    gemini: '',
    openrouter: ''
  }
};

export default function App() {
  // 1. Core State
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [selectedDemoId, setSelectedDemoId] = useState<string>('demo_1');
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>('idle');
  
  // Pipeline Results
  const [stageAResult, setStageAResult] = useState<StageAResult | null>(null);
  const [stageBResult, setStageBResult] = useState<StageBResult | null>(null);
  
  // Controls & UI States
  const [activeTab, setActiveTab] = useState<'blueprint' | 'settings'>('blueprint');
  const [showStageADebug, setShowStageADebug] = useState<boolean>(false);
  const [showStageBDebug, setShowStageBDebug] = useState<boolean>(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 2. Load API keys from LocalStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('plan2cube_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSettings(parsed);
      } catch (e) {
        console.error('Failed to parse saved settings', e);
      }
    }
    // Load default demo Stage A and B immediately so 3D renders right away for quick onboarding
    loadDemo(DEMO_PLANS[0]);
  }, []);

  // Save settings on update
  const handleSettingsChange = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem('plan2cube_settings', JSON.stringify(newSettings));
  };

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const loadDemo = (demo: DemoPlan) => {
    setUploadedImage(null);
    setSelectedDemoId(demo.id);
    setStageAResult(demo.stageA);
    setStageBResult(demo.stageB);
    setPipelineStatus('ready');
    setErrorMsg(null);
    setLogs([`[System] Loaded pre-packaged blueprint: "${demo.name}"`, `[System] 3D mesh successfully built offline.`]);
  };

  // 3. Execution Pipeline orchestrator
  const runAiPipeline = async () => {
    if (!uploadedImage) {
      setErrorMsg('Please upload and confirm a blueprint image first.');
      return;
    }

    if (settings.provider === 'offline') {
      setErrorMsg(
        'You are currently in Offline Demo mode. To process custom uploaded floor plans, please switch to Google Gemini in the Settings Panel (it now works for free out of the box using our server-side integration!).'
      );
      return;
    }

    setPipelineStatus('stage_a_extracting');
    setErrorMsg(null);
    setLogs([]);
    addLog('Initiating Stage A: Vision Transcription...');
    addLog(`Sending plan scan to ${settings.provider} vision layer...`);

    try {
      // STAGE A: Extraction Call
      const aResult = await executeStageA(settings, uploadedImage);
      setStageAResult(aResult);
      addLog('Stage A completed! Transcribed dimension strings, room labels, and wall lines.');

      // STAGE B: Reconstruction Call
      setPipelineStatus('stage_b_reconstructing');
      addLog('Initiating Stage B: 3D Right-Angle Snapping...');
      addLog('Executing geometry solver on extracted JSON text...');

      const bResult = await executeStageB(settings, aResult);
      setStageBResult(bResult);
      addLog('Stage B completed! Orthogonal right angles snapped, room polygons computed, and scale aligned.');

      setPipelineStatus('ready');
      addLog('Successfully constructed in-browser 3D model!');
    } catch (err: any) {
      console.error(err);
      setPipelineStatus('error');
      setErrorMsg(err.message || 'An error occurred during pipeline execution.');
      addLog(`❌ Pipeline Error: ${err.message || 'Unknown error'}`);
    }
  };

  const handleCustomImageConfirmed = (dataUrl: string) => {
    setUploadedImage(dataUrl);
    setSelectedDemoId('');
    setStageAResult(null);
    setStageBResult(null);
    setPipelineStatus('idle');
    setErrorMsg(null);
    setLogs([`[System] Uploaded custom floor plan scan. Ready to parse.`]);
  };

  const activeDemo = DEMO_PLANS.find(p => p.id === selectedDemoId);

  return (
    <div className="min-h-screen bg-[#0F0F11] text-[#E0E0E0] font-sans selection:bg-[#38BDF8]/20 selection:text-[#38BDF8] flex flex-col border-[6px] border-[#1A1A1D]">
      
      {/* Visual Top Branding Bar */}
      <header className="h-16 flex items-center justify-between px-6 bg-[#151619] border-b border-[#2A2B2F] shadow-lg sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#1D1E22] flex items-center justify-center rounded border border-[#2A2B2F]">
            <svg className="w-5 h-5 text-[#38BDF8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
            </svg>
          </div>
          <div>
            <h1 className="text-xs font-bold tracking-widest text-white uppercase flex items-center gap-2">
              Plan2Cube
              <span className="text-[#38BDF8] text-[9px] font-mono opacity-80 bg-[#38BDF8]/10 px-1.5 py-0.5 rounded border border-[#38BDF8]/20">v0.1.0-PROTOTYPE</span>
            </h1>
            <p className="text-[9px] text-[#8E9299] font-mono tracking-tighter uppercase">2D_ARCH_TO_3D_EXTRUDER</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 mr-2 border-r border-[#2A2B2F] pr-4">
            <div className="flex flex-col items-end">
              <span className="text-[8px] text-[#8E9299] uppercase font-mono">ACTIVE_ENGINE</span>
              <span className="text-[10px] text-[#38BDF8] font-mono font-bold uppercase">{settings.provider === 'offline' ? 'LOCAL_DEMO' : settings.provider}</span>
            </div>
            <div className={`w-2 h-2 rounded-full ${settings.provider === 'offline' ? 'bg-[#10B981] shadow-[0_0_8px_#10B981]' : 'bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]'}`}></div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('blueprint')}
              className={`px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition-all ${
                activeTab === 'blueprint'
                  ? 'bg-[#2A2B2F] border border-[#3A3F47] text-white shadow-sm'
                  : 'text-[#8E9299] hover:text-white'
              }`}
            >
              Blueprint Workspace
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                activeTab === 'settings'
                  ? 'bg-[#38BDF8] text-black border border-[#38BDF8]'
                  : 'text-[#8E9299] hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" /> BYOK Config
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Body */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-6 py-8">
        
        {activeTab === 'settings' ? (
          <div className="max-w-2xl mx-auto">
            <SettingsPanel settings={settings} onSettingsChange={handleSettingsChange} />
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Introductory Callout banner */}
            <div className="bg-[#151619] border border-[#2A2B2F] rounded-lg p-6 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden bg-dot-grid">
              <div className="space-y-1 max-w-2xl z-10">
                <div className="flex items-center gap-2">
                  <span className="bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/30 text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded">Core Tech Showcase</span>
                  <p className="text-[10px] font-mono text-[#8E9299]">BYPASSES EXPENSIVE CAD TRACE PROCESSES</p>
                </div>
                <h2 className="text-base font-bold uppercase tracking-wide text-white">Convert raw blueprint drafts into exportable solid-wall meshes.</h2>
                <p className="text-xs text-[#8E9299] leading-relaxed font-mono">
                  Plan2Cube uses a dual-stage vision-to-geometry pipeline. It first transcribes measurement strings and walls as raw coordinates (Stage A), snaps orthogonal intersections to precise right-angles (Stage B), and renders a real-time editable 3D preview in your browser ready for Blender.
                </p>
              </div>

              {/* Reset to Demo Button */}
              <button
                onClick={() => loadDemo(DEMO_PLANS[0])}
                className="shrink-0 flex items-center gap-1.5 bg-[#2A2B2F] hover:bg-[#3A3F47] text-white border border-[#3A3F47] rounded px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider transition-all z-10"
              >
                <RotateCcw className="w-4 h-4 text-[#38BDF8]" /> Reset Workspace
              </button>
            </div>

            {/* Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Column: Plan Upload and API Pipeline execution controls */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* 1. Selector block for preloaded plans or Custom Scan Upload */}
                <div className="bg-[#151619] border border-[#2A2B2F] rounded-lg p-5 space-y-4">
                  <h3 className="text-[10px] font-bold text-white uppercase tracking-widest flex items-center gap-1.5 border-b border-[#2A2B2F] pb-2">
                    <FileText className="w-4 h-4 text-[#38BDF8]" /> 1. Select Blueprint Source
                  </h3>

                  {/* Preset Buttons */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {DEMO_PLANS.map(demo => (
                      <button
                        key={demo.id}
                        onClick={() => loadDemo(demo)}
                        className={`p-3 border rounded text-left transition-all duration-150 ${
                          selectedDemoId === demo.id
                            ? 'border-[#38BDF8] bg-[#38BDF8]/10 text-[#38BDF8] shadow-[0_0_15px_rgba(56,189,248,0.1)]'
                            : 'border-[#2A2B2F] bg-[#1D1E22]/60 hover:border-[#3A3F47] text-[#8E9299]'
                        }`}
                      >
                        <div className="text-xs font-bold uppercase tracking-wide truncate">{demo.name}</div>
                        <div className="text-[9px] text-[#8E9299] font-mono mt-1">Preloaded offline dataset</div>
                      </button>
                    ))}
                  </div>

                  {/* Or Custom Upload Divider */}
                  <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-[#2A2B2F]"></div>
                    <span className="flex-shrink mx-3 text-[9px] text-[#8E9299] font-mono uppercase tracking-widest">Or upload custom scan</span>
                    <div className="flex-grow border-t border-[#2A2B2F]"></div>
                  </div>

                  {/* Upload Drop Zone / Canvas preprocess */}
                  <UploadSection onImageSelected={handleCustomImageConfirmed} />
                </div>

                {/* 2. Pipeline Controls & Active Logs (Only shown if custom image selected) */}
                {(uploadedImage || selectedDemoId) && (
                  <div className="bg-[#151619] border border-[#2A2B2F] rounded-lg p-5 space-y-4">
                    <h3 className="text-[10px] font-bold text-white uppercase tracking-widest flex items-center gap-1.5 border-b border-[#2A2B2F] pb-2">
                      <Sparkles className="w-4 h-4 text-[#38BDF8]" /> 2. Execute 3D Reconstruct
                    </h3>

                    {uploadedImage ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2.5 p-3 bg-[#38BDF8]/10 border border-[#38BDF8]/20 rounded text-[#8E9299] text-[10px] font-mono uppercase tracking-wide">
                          <Info className="w-4 h-4 text-[#38BDF8] shrink-0" />
                          <p className="leading-relaxed">
                            Using custom scan. Pipeline will call configured AI models (BYOK). Ensure your API keys are defined.
                          </p>
                        </div>

                        {pipelineStatus === 'idle' && (
                          <button
                            onClick={runAiPipeline}
                            className="w-full flex items-center justify-center gap-2 bg-[#38BDF8] text-black hover:bg-[#0EA5E9] active:bg-[#0284c7] font-bold py-3 rounded text-xs uppercase tracking-widest shadow-[0_4px_10px_rgba(56,189,248,0.2)] transition-all"
                          >
                            <Play className="w-4 h-4 fill-current text-black" /> Fire Dual-Stage Reconstruction
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#38BDF8] font-mono bg-[#0a0a0b] border border-[#2A2B2F] p-3 rounded leading-relaxed uppercase tracking-wide">
                        <span className="font-bold text-[#10B981]">✓ Preset Dataset active:</span> Since you are playing with a preset, the pipeline results are preloaded offline.
                      </div>
                    )}

                    {/* Progress indicators and logs */}
                    {logs.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-[9px] font-bold text-[#8E9299] uppercase tracking-wider font-mono">
                          <span>Build Terminal logs</span>
                          {pipelineStatus !== 'idle' && pipelineStatus !== 'ready' && pipelineStatus !== 'error' && (
                            <span className="animate-pulse text-[#38BDF8]">Running...</span>
                          )}
                        </div>
                        <div className="bg-[#0a0a0b] text-[#38BDF8] rounded p-3 font-mono text-[10px] space-y-1 max-h-36 overflow-y-auto border border-[#2A2B2F]">
                          {logs.map((log, i) => (
                            <div key={i} className="leading-relaxed truncate">{log}</div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Error Alerts */}
                    {errorMsg && (
                      <div className="flex gap-2.5 p-3.5 bg-[#EF4444]/10 border border-[#EF4444]/20 rounded text-[#EF4444] text-[10px] leading-normal font-mono uppercase tracking-wide">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-[#EF4444] mt-0.5" />
                        <div>
                          <p className="font-bold">Execution Stopped</p>
                          <p className="text-[10px] mt-0.5 opacity-80">{errorMsg}</p>
                          <button
                            onClick={() => setActiveTab('settings')}
                            className="text-[10px] text-[#38BDF8] font-bold hover:underline mt-2 block uppercase tracking-wider"
                          >
                            Configure API Keys in Settings Panel →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Collapsible Debug Panels: Stage A & Stage B JSON */}
                {stageAResult && (
                  <div className="border border-[#2A2B2F] rounded-lg bg-[#151619] overflow-hidden shadow-lg">
                    
                    {/* Stage A Collapsible Header */}
                    <button
                      onClick={() => setShowStageADebug(!showStageADebug)}
                      className="w-full px-5 py-3.5 flex justify-between items-center bg-[#1D1E22] border-b border-[#2A2B2F] hover:bg-[#2A2B2F] transition-colors"
                    >
                      <div className="text-left">
                        <span className="bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/30 text-[8px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded">Stage A Result</span>
                        <h4 className="text-xs font-bold text-white mt-1 uppercase tracking-wider">Transcribed Drawing Features</h4>
                      </div>
                      {showStageADebug ? <ChevronUp className="w-4 h-4 text-[#38BDF8]" /> : <ChevronDown className="w-4 h-4 text-[#8E9299]" />}
                    </button>

                    {showStageADebug && (
                      <div className="p-4 space-y-4 border-t border-[#2A2B2F]">
                        {/* Summary labels */}
                        <div className="grid grid-cols-2 gap-3 text-[10px] font-mono text-[#8E9299] bg-[#0a0a0b] p-3 rounded border border-[#2A2B2F] uppercase tracking-wide">
                          <div>Stated Scale:</div>
                          <div className="text-right font-bold text-white">{stageAResult.scale_found ? stageAResult.scale_text || 'Found' : 'Not detected'}</div>
                          <div>Dimensions read:</div>
                          <div className="text-right font-bold text-white">{stageAResult.dimension_strings.length} strings</div>
                          <div>Lines Traced:</div>
                          <div className="text-right font-bold text-white">{stageAResult.wall_lines_px.length} segments</div>
                        </div>

                        {/* Low confidence warnings */}
                        {stageAResult.low_confidence_flags.length > 0 && (
                          <div className="p-3 bg-[#EF4444]/10 rounded border border-[#EF4444]/20 text-[#EF4444] text-[10px] font-mono space-y-1 uppercase tracking-tight">
                            <div className="font-bold uppercase tracking-wider text-[9px] flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> Transcription Flags ({stageAResult.low_confidence_flags.length})
                            </div>
                            <ul className="list-disc pl-3.5">
                              {stageAResult.low_confidence_flags.map((flag, idx) => (
                                <li key={idx}>{flag}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Raw JSON scrollbox */}
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-bold text-[#8E9299] uppercase tracking-widest font-mono">Raw Transcription JSON Output</label>
                          <pre className="bg-[#0a0a0b] text-[#38BDF8] text-[10px] font-mono p-3 rounded border border-[#2A2B2F] overflow-x-auto max-h-56 scrollbar-thin">
                            {JSON.stringify(stageAResult, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {stageBResult && (
                  <div className="border border-[#2A2B2F] rounded-lg bg-[#151619] overflow-hidden shadow-lg">
                    
                    {/* Stage B Collapsible Header */}
                    <button
                      onClick={() => setShowStageBDebug(!showStageBDebug)}
                      className="w-full px-5 py-3.5 flex justify-between items-center bg-[#1D1E22] border-b border-[#2A2B2F] hover:bg-[#2A2B2F] transition-colors"
                    >
                      <div className="text-left">
                        <span className="bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/30 text-[8px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded">Stage B Result</span>
                        <h4 className="text-xs font-bold text-white mt-1 uppercase tracking-wider">Reconstructed Meter Geometry</h4>
                      </div>
                      {showStageBDebug ? <ChevronUp className="w-4 h-4 text-[#10B981]" /> : <ChevronDown className="w-4 h-4 text-[#8E9299]" />}
                    </button>

                    {showStageBDebug && (
                      <div className="p-4 space-y-4 border-t border-[#2A2B2F]">
                        {/* Summary labels */}
                        <div className="grid grid-cols-2 gap-3 text-[10px] font-mono text-[#8E9299] bg-[#0a0a0b] p-3 rounded border border-[#2A2B2F] uppercase tracking-wide">
                          <div>Derived m/px Scale:</div>
                          <div className="text-right font-bold text-white">{stageBResult.scale_meters_per_unit.toFixed(5)}</div>
                          <div>Snapped Rooms:</div>
                          <div className="text-right font-bold text-white">{stageBResult.rooms.length} regions</div>
                          <div>Estimated Walls:</div>
                          <div className="text-right font-bold text-[#38BDF8]">
                            {stageBResult.walls.filter(w => w.source === 'estimated').length} of {stageBResult.walls.length}
                          </div>
                        </div>

                        {/* Reconstruction notes */}
                        {stageBResult.reconstruction_notes.length > 0 && (
                          <div className="p-3 bg-[#38BDF8]/10 rounded border border-[#38BDF8]/20 text-[#38BDF8] text-[10px] font-mono space-y-1 uppercase tracking-tight">
                            <div className="font-bold uppercase tracking-wider text-[9px]">Reconstruction & Snapping Solver Log</div>
                            <ul className="list-disc pl-3.5">
                              {stageBResult.reconstruction_notes.map((note, idx) => (
                                <li key={idx}>{note}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Raw JSON scrollbox */}
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-bold text-[#8E9299] uppercase tracking-widest font-mono">Raw Procedural Geometry JSON Output</label>
                          <pre className="bg-[#0a0a0b] text-[#38BDF8] text-[10px] font-mono p-3 rounded border border-[#2A2B2F] overflow-x-auto max-h-56 scrollbar-thin">
                            {JSON.stringify(stageBResult, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>

              {/* Right Column: Visual Stage (2D drawing and 3D Modeling viewport) */}
              <div className="lg:col-span-7 space-y-8">
                
                {/* 2D Original Sketch / Representation Box */}
                {activeDemo && (
                  <div className="bg-[#151619] border border-[#2A2B2F] rounded-lg p-5 shadow-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">Active 2D Floor Plan Drawing</h3>
                      <span className="text-[9px] font-mono text-[#38BDF8] font-semibold uppercase bg-[#38BDF8]/10 border border-[#38BDF8]/30 px-2 py-0.5 rounded">Active Plan Source</span>
                    </div>

                    <div
                      className="border border-[#2A2B2F] rounded overflow-hidden flex items-center justify-center p-2 bg-[#0a0a0b] bg-dot-grid"
                      style={{ height: '240px' }}
                      dangerouslySetInnerHTML={{ __html: activeDemo.imageRepresentation }}
                    />
                    
                    <div className="text-[10px] text-[#8E9299] font-mono text-center uppercase tracking-wider">
                      "{activeDemo.description}"
                    </div>
                  </div>
                )}

                {/* Custom Image Preview fallback (when uploading custom image without key yet) */}
                {uploadedImage && !selectedDemoId && !stageBResult && (
                  <div className="bg-[#151619] border border-[#2A2B2F] rounded-lg p-5 shadow-lg space-y-3">
                    <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">Custom Plan Scan Preview</h3>
                    <div className="border border-[#2A2B2F] rounded overflow-hidden flex items-center justify-center p-4 bg-[#0a0a0b] bg-dot-grid" style={{ height: '240px' }}>
                      <img src={uploadedImage} alt="Uploaded plan draft" className="max-h-full max-w-full rounded border border-[#2A2B2F] object-contain shadow-lg bg-white" />
                    </div>
                    <div className="text-[10px] text-[#8E9299] font-mono text-center uppercase tracking-wider">
                      Click <span className="font-bold text-[#38BDF8]">"Fire Dual-Stage Reconstruction"</span> above to trigger Stage A & B geometry build.
                    </div>
                  </div>
                )}

                {/* 3D Scene viewport */}
                {stageBResult ? (
                  <div className="h-[540px]">
                    <ThreeCanvas data={stageBResult} fileName={activeDemo?.name || 'custom_plan'} />
                  </div>
                ) : (
                  <div className="h-[400px] border border-dashed border-[#2A2B2F] rounded-lg flex flex-col items-center justify-center bg-[#151619]/40 p-6 text-center">
                    <div className="p-4 bg-[#1D1E22] rounded-lg text-[#8E9299] border border-[#2A2B2F] mb-4">
                      <Boxes className="w-8 h-8 text-[#38BDF8]" />
                    </div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">3D Viewport Idle</h4>
                    <p className="text-[10px] text-[#8E9299] max-w-md mt-1 font-mono uppercase tracking-tight">
                      Procedural mesh construction launches as soon as Stage B reconstruction delivers validated meter geometries.
                    </p>
                  </div>
                )}

              </div>

            </div>
          </div>
        )}
      </main>

      {/* Industrial Spec footer bar */}
      <footer className="h-9 bg-[#0a0a0b] border-t border-[#2A2B2F] px-6 flex items-center justify-between text-[10px] font-mono text-[#8E9299] shrink-0 uppercase tracking-wider">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1.5 font-bold">
            <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]"></span> READY_FOR_RECONSTRUCTION
          </span>
          <span className="text-[#2A2B2F]">|</span>
          <span className="text-[#38BDF8]">MEM: 12.4MB</span>
          <span className="text-[#2A2B2F] hidden sm:inline">|</span>
          <span className="hidden sm:inline">Triangles: {stageBResult ? stageBResult.walls.length * 12 : 0}</span>
        </div>
        <div className="flex items-center gap-4">
          <span>BYOK_PROVIDER: {settings.provider.toUpperCase()}</span>
          <span className="text-[#2A2B2F]">|</span>
          <span className="flex items-center text-white font-bold">
            {settings.provider === 'offline' ? 'OFFLINE_MODE' : 'ONLINE'}
          </span>
        </div>
      </footer>
    </div>
  );
}

