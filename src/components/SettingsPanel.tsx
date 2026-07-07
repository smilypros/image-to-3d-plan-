/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppSettings, ProviderType } from '../types';
import { Key, ShieldAlert, Cpu, Check, HelpCircle } from 'lucide-react';

interface SettingsPanelProps {
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
}

const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Fastest, Highly Accurate)' },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro (Precision Logic, Paid Key)' },
  { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash (Legacy)' },
  { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro (Legacy)' }
];

const OPENROUTER_MODELS = [
  { id: 'meta-llama/llama-3.2-11b-vision-instruct:free', name: 'Llama 3.2 11B Vision (Free)' },
  { id: 'qwen/qwen-2-vl-7b-instruct:free', name: 'Qwen-2 VL 7B (Free)' },
  { id: 'google/gemini-flash-1.5-8b:free', name: 'Gemini 1.5 Flash 8B (Free)' }
];

export default function SettingsPanel({ settings, onSettingsChange }: SettingsPanelProps) {
  
  const handleProviderChange = (provider: ProviderType) => {
    onSettingsChange({
      ...settings,
      provider
    });
  };

  const handleKeyChange = (provider: 'gemini' | 'openrouter', value: string) => {
    onSettingsChange({
      ...settings,
      apiKeys: {
        ...settings.apiKeys,
        [provider]: value
      }
    });
  };

  const handleModelChange = (field: 'geminiModel' | 'openrouterModel', value: string) => {
    onSettingsChange({
      ...settings,
      [field]: value
    });
  };

  return (
    <div id="settings_panel_card" className="bg-[#151619] border border-[#2A2B2F] rounded-lg shadow-lg p-6 space-y-6">
      <div className="flex items-center gap-2 border-b border-[#2A2B2F] pb-3">
        <Key className="w-4 h-4 text-[#38BDF8]" />
        <h3 className="text-xs font-bold text-white uppercase tracking-widest">BYOK CONTROL INTERFACE</h3>
      </div>

      {/* Provider Selector buttons */}
      <div>
        <label className="block text-[10px] font-mono uppercase tracking-widest text-[#8E9299] mb-2">ACTIVE PROCESSING PIPELINE</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          
          {/* Offline */}
          <button
            onClick={() => handleProviderChange('offline')}
            className={`flex flex-col items-start p-3 border rounded-lg text-left transition-all duration-150 relative ${
              settings.provider === 'offline'
                ? 'border-[#38BDF8] bg-[#38BDF8]/10 text-[#38BDF8] shadow-[0_0_15px_rgba(56,189,248,0.1)]'
                : 'border-[#2A2B2F] bg-[#1D1E22]/60 hover:border-[#3A3F47] text-[#8E9299]'
            }`}
          >
            <div className="flex justify-between items-center w-full mb-1">
              <span className="text-xs font-bold uppercase tracking-wider">OFFLINE DEMO</span>
              {settings.provider === 'offline' && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="text-[10px] text-[#8E9299] leading-normal font-mono uppercase tracking-tighter">Local datasets bypass.</span>
          </button>

          {/* Gemini */}
          <button
            onClick={() => handleProviderChange('gemini')}
            className={`flex flex-col items-start p-3 border rounded-lg text-left transition-all duration-150 relative ${
              settings.provider === 'gemini'
                ? 'border-[#38BDF8] bg-[#38BDF8]/10 text-[#38BDF8] shadow-[0_0_15px_rgba(56,189,248,0.1)]'
                : 'border-[#2A2B2F] bg-[#1D1E22]/60 hover:border-[#3A3F47] text-[#8E9299]'
            }`}
          >
            <div className="flex justify-between items-center w-full mb-1">
              <span className="text-xs font-bold uppercase tracking-wider">GOOGLE GEMINI</span>
              {settings.provider === 'gemini' && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="text-[10px] text-[#8E9299] leading-normal font-mono uppercase tracking-tighter">Native vision & reconstruct (Free!).</span>
          </button>

          {/* OpenRouter */}
          <button
            onClick={() => handleProviderChange('openrouter')}
            className={`flex flex-col items-start p-3 border rounded-lg text-left transition-all duration-150 relative ${
              settings.provider === 'openrouter'
                ? 'border-[#38BDF8] bg-[#38BDF8]/10 text-[#38BDF8] shadow-[0_0_15px_rgba(56,189,248,0.1)]'
                : 'border-[#2A2B2F] bg-[#1D1E22]/60 hover:border-[#3A3F47] text-[#8E9299]'
            }`}
          >
            <div className="flex justify-between items-center w-full mb-1">
              <span className="text-xs font-bold uppercase tracking-wider">OPENROUTER</span>
              {settings.provider === 'openrouter' && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="text-[10px] text-[#8E9299] leading-normal font-mono uppercase tracking-tighter">Open-source gateway.</span>
          </button>

        </div>
      </div>

      {/* Subsettings based on Provider */}
      <div className="bg-[#0a0a0b] border border-[#2A2B2F] rounded-lg p-4 space-y-4">
        {settings.provider === 'offline' && (
          <div className="text-[10px] text-[#8E9299] space-y-1.5 font-mono leading-relaxed uppercase tracking-wide">
            <p className="font-bold text-[#10B981]">🔌 Running in Zero-Infrastructure Demo Mode</p>
            <p>You do not need any API key or subscription. Simply upload any plan (or choose a preset) and the system will mock out or utilize realistic local parsing to demo the complete 3D scene construction and GLB export system instantly.</p>
          </div>
        )}

        {settings.provider === 'gemini' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#8E9299] mb-1">Google Gemini API Key (Optional)</label>
              <input
                type="password"
                placeholder="Optional (Free server-side key enabled)"
                value={settings.apiKeys.gemini}
                onChange={(e) => handleKeyChange('gemini', e.target.value)}
                className="w-full bg-[#1D1E22] border border-[#2A2B2F] text-white rounded px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#38BDF8]"
              />
              <p className="text-[9px] text-[#8E9299] mt-1 font-mono uppercase">Leave blank to use pre-configured free server-side key, or input your own API key via <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-[#38BDF8] underline">Google AI Studio</a>.</p>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#8E9299] mb-1">Vision Model Selection</label>
              <select
                value={settings.geminiModel}
                onChange={(e) => handleModelChange('geminiModel', e.target.value)}
                className="w-full bg-[#1D1E22] border border-[#2A2B2F] text-white rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#38BDF8]"
              >
                {GEMINI_MODELS.map(m => (
                  <option key={m.id} value={m.id} className="bg-[#151619] text-white">{m.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {settings.provider === 'openrouter' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#8E9299] mb-1">OpenRouter API Key</label>
              <input
                type="password"
                placeholder="sk-or-v1-..."
                value={settings.apiKeys.openrouter}
                onChange={(e) => handleKeyChange('openrouter', e.target.value)}
                className="w-full bg-[#1D1E22] border border-[#2A2B2F] text-white rounded px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#38BDF8]"
              />
              <p className="text-[9px] text-[#8E9299] mt-1 font-mono uppercase">Get a free or paid key via <a href="https://openrouter.ai/" target="_blank" rel="noopener noreferrer" className="text-[#38BDF8] underline">OpenRouter</a>.</p>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-[#8E9299] mb-1">Pluggable Vision Model Selection</label>
              <select
                value={settings.openrouterModel}
                onChange={(e) => handleModelChange('openrouterModel', e.target.value)}
                className="w-full bg-[#1D1E22] border border-[#2A2B2F] text-white rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#38BDF8]"
              >
                {OPENROUTER_MODELS.map(m => (
                  <option key={m.id} value={m.id} className="bg-[#151619] text-white">{m.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Browser LocalStorage warning */}
      <div className="flex gap-2.5 p-3.5 bg-[#EF4444]/10 border border-[#EF4444]/30 rounded text-[#E0E0E0] text-[10px] font-mono leading-relaxed uppercase tracking-wider">
        <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-[#EF4444]">LOCAL_STORAGE_SECURED:</span> Your API keys are saved directly within your personal browser session (`localStorage`). They are used purely for client-side fetches and are never uploaded to any shared servers or cloud databases.
        </div>
      </div>
    </div>
  );
}
