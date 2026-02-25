/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Heart, 
  LayoutGrid, 
  User, 
  Filter, 
  ExternalLink, 
  AlertCircle, 
  CheckCircle2,
  Bookmark
} from 'lucide-react';

interface Brand {
  id: number;
  name: string;
  description: string;
  category: string;
  values_list: string;
  image_url: string;
  website: string;
}

interface DBStatus {
  status: 'connected' | 'error' | 'loading';
  message: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'feed' | 'saved'>('feed');
  const [brands, setBrands] = useState<Brand[]>([]);
  const [savedBrands, setSavedBrands] = useState<number[]>([]);
  const [category, setCategory] = useState('All');
  const [dbStatus, setDbStatus] = useState<DBStatus>({ status: 'loading', message: 'Checking database...' });
  const [saveState, setSaveState] = useState<{ status: 'idle' | 'saving' | 'success' | 'error', message: string }>({ status: 'idle', message: '' });

  const categories = ['All', 'Fashion', 'Furniture', 'Makeup'];

  useEffect(() => {
    fetchDBStatus();
    fetchBrands();
    fetchSaved();
  }, [category]);

  const fetchDBStatus = async () => {
    try {
      const res = await fetch('/api/db-status');
      const data = await res.json();
      setDbStatus(data);
    } catch (err) {
      setDbStatus({ status: 'error', message: 'Failed to connect to backend' });
    }
  };

  const fetchBrands = async () => {
    try {
      const res = await fetch(`/api/brands?category=${category}`);
      const data = await res.json();
      setBrands(data);
    } catch (err) {
      console.error('Error fetching brands:', err);
    }
  };

  const fetchSaved = async () => {
    try {
      const res = await fetch('/api/saved');
      const data = await res.json();
      setSavedBrands(data.map((b: Brand) => b.id));
    } catch (err) {
      console.error('Error fetching saved:', err);
    }
  };

  const toggleSave = async (brandId: number) => {
    setSaveState({ status: 'saving', message: 'Updating...' });
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandId }),
      });
      const data = await res.json();
      
      if (data.status === 'saved') {
        setSavedBrands(prev => [...prev, brandId]);
        setSaveState({ status: 'success', message: 'Brand saved successfully' });
      } else {
        setSavedBrands(prev => prev.filter(id => id !== brandId));
        setSaveState({ status: 'success', message: 'Brand removed from saves' });
      }
      
      if (activeTab === 'saved') fetchSaved();
      
      setTimeout(() => setSaveState({ status: 'idle', message: '' }), 2000);
    } catch (err) {
      setSaveState({ status: 'error', message: 'Failed to update save state' });
    }
  };

  const displayBrands = activeTab === 'feed' 
    ? brands 
    : brands.filter(b => savedBrands.includes(b.id));

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#1A1A1A] font-sans pb-20">
      {/* Error/Status Log */}
      <div className="bg-white border-b border-black/5 px-4 py-2 flex flex-col gap-1 text-[10px] font-mono uppercase tracking-wider sticky top-0 z-50 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="opacity-50">DB_CONN:</span>
            <span className={dbStatus.status === 'connected' ? 'text-emerald-600' : 'text-rose-600'}>
              {dbStatus.status === 'connected' ? <CheckCircle2 size={10} className="inline mr-1" /> : <AlertCircle size={10} className="inline mr-1" />}
              {dbStatus.message}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="opacity-50">USER_DATA:</span>
            <span className={saveState.status === 'error' ? 'text-rose-600' : 'text-emerald-600'}>
              {saveState.status === 'idle' ? 'READY' : saveState.message}
            </span>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="px-4 py-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight italic font-serif">Ethos</h1>
          <div className="flex gap-4">
            <button className="p-2 rounded-full bg-white shadow-sm border border-black/5">
              <Search size={20} />
            </button>
            <button className="p-2 rounded-full bg-white shadow-sm border border-black/5">
              <User size={20} />
            </button>
          </div>
        </div>

        {/* Categories Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                category === cat 
                  ? 'bg-[#1A1A1A] text-white shadow-md' 
                  : 'bg-white text-[#1A1A1A] border border-black/5 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Main Feed */}
      <main className="px-4">
        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
          <AnimatePresence mode="popLayout">
            {displayBrands.map((brand) => (
              <motion.div
                key={brand.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="break-inside-avoid bg-white rounded-2xl overflow-hidden shadow-sm border border-black/5 group cursor-pointer"
              >
                <div className="relative aspect-auto">
                  <img 
                    src={brand.image_url} 
                    alt={brand.name}
                    className="w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSave(brand.id);
                      }}
                      className={`p-2 rounded-full backdrop-blur-md transition-colors ${
                        savedBrands.includes(brand.id) 
                          ? 'bg-rose-500 text-white' 
                          : 'bg-white/80 text-[#1A1A1A]'
                      }`}
                    >
                      <Heart size={16} fill={savedBrands.includes(brand.id) ? "currentColor" : "none"} />
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-sm">{brand.name}</h3>
                    <a 
                      href={brand.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-[#1A1A1A]"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed">
                    {brand.description}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {brand.values_list.split(',').map(val => (
                      <span key={val} className="text-[9px] font-bold uppercase tracking-wider text-[#1A1A1A] bg-gray-100 px-2 py-0.5 rounded">
                        {val.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        
        {displayBrands.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Bookmark size={48} strokeWidth={1} className="mb-4 opacity-20" />
            <p className="text-sm italic">Nothing here yet. Discover what moves you.</p>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-xl border border-black/5 rounded-full px-6 py-3 shadow-2xl flex items-center gap-8 z-50">
        <button 
          onClick={() => setActiveTab('feed')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'feed' ? 'text-[#1A1A1A]' : 'text-gray-400'}`}
        >
          <LayoutGrid size={24} />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Feed</span>
        </button>
        <button 
          onClick={() => setActiveTab('saved')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'saved' ? 'text-[#1A1A1A]' : 'text-gray-400'}`}
        >
          <Heart size={24} fill={activeTab === 'saved' ? "currentColor" : "none"} />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Saved</span>
        </button>
      </nav>
    </div>
  );
}
