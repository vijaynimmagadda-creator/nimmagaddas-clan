import { useState, useEffect } from 'react';
import { MessageCircle, Check, Flame, AlertCircle, Award, BookOpen, PlusCircle, X } from 'lucide-react';
import { Ancestor } from '../types';
import { ancestorsSync } from '../lib/firebase';

interface MemorialTabProps {
  searchQuery: string;
}

export default function MemorialTab({ searchQuery }: MemorialTabProps) {
  const [ancestors, setAncestors] = useState<Ancestor[]>(() => {
    const saved = localStorage.getItem('family_ancestors_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out the sample ones so they start clean
          const cleanSaved = parsed.filter((m: any) => m.id !== 'mem-father' && m.id !== 'mem-grandpa' && m.id !== 'mem-grandma');
          localStorage.setItem('family_ancestors_list', JSON.stringify(cleanSaved));
          return cleanSaved;
        }
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [selectedAncestorId, setSelectedAncestorId] = useState<string | null>(() => {
    const saved = localStorage.getItem('family_ancestors_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Ancestor[];
        const cleanSaved = parsed.filter((m: any) => m.id !== 'mem-father' && m.id !== 'mem-grandpa' && m.id !== 'mem-grandma');
        if (cleanSaved && cleanSaved.length > 0) return cleanSaved[0].id;
      } catch (e) {
        console.error(e);
      }
    }
    return null;
  });

  // Modal / Add Form State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formBirthYear, setFormBirthYear] = useState('');
  const [formDeathYear, setFormDeathYear] = useState('');
  const [formQuote, setFormQuote] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formAchievements, setFormAchievements] = useState('');

  const [newTribute, setNewTribute] = useState('');
  const [newTributeAuthor, setNewTributeAuthor] = useState('Vijay Nimmagadda');

  useEffect(() => {
    localStorage.setItem('family_ancestors_list', JSON.stringify(ancestors));
    ancestorsSync.updateRemote(ancestors).catch(err => console.error("Firestore sync ancestors error:", err));
  }, [ancestors]);

  // Sync state from Firestore changes
  useEffect(() => {
    const handleSync = () => {
      const saved = localStorage.getItem('family_ancestors_list');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setAncestors(parsed);
          // Auto-select first if none is selected
          if (parsed.length > 0 && !selectedAncestorId) {
            setSelectedAncestorId(parsed[0].id);
          }
        } catch (e) {
          console.error(e);
        }
      }
    };
    window.addEventListener('family_db_sync', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('family_db_sync', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [selectedAncestorId]);

  const handleLightCandle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setAncestors(prev => prev.map(anc => {
      if (anc.id === id) return { ...anc, candleCount: anc.candleCount + 1 };
      return anc;
    }));
  };

  const handleAddTribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAncestorId || !newTribute.trim()) return;

    setAncestors(prev => prev.map(anc => {
      if (anc.id === selectedAncestorId) {
        return {
          ...anc,
          tributes: [
            ...anc.tributes,
            {
              id: 'tribute-' + Date.now(),
              author: newTributeAuthor.trim() || 'Vijay Nimmagadda',
              text: newTribute.trim(),
              date: new Date().toISOString().split('T')[0]
            }
          ]
        };
      }
      return anc;
    }));

    setNewTribute('');
  };

  const handleCreateAncestor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const newAnc: Ancestor = {
      id: 'anc-' + Date.now(),
      name: formName.trim(),
      role: formRole.trim() || 'Beloved Family Elder',
      birthYear: parseInt(formBirthYear) || 1900,
      deathYear: parseInt(formDeathYear) || new Date().getFullYear(),
      quote: formQuote.trim() || 'Remembering a life beautifully lived.',
      bio: formBio.trim() || 'No detailed biography provided yet.',
      achievements: formAchievements.split(',').map(a => a.trim()).filter(a => a.length > 0),
      candleCount: 0,
      tributes: []
    };

    setAncestors(prev => {
      const updated = [...prev, newAnc];
      localStorage.setItem('family_ancestors_list', JSON.stringify(updated));
      return updated;
    });

    setSelectedAncestorId(newAnc.id);
    setIsAddOpen(false);

    // Reset Form
    setFormName('');
    setFormRole('');
    setFormBirthYear('');
    setFormDeathYear('');
    setFormQuote('');
    setFormBio('');
    setFormAchievements('');
  };

  const filteredAncestors = ancestors.filter(anc =>
    anc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    anc.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedAncestor = ancestors.find(a => a.id === selectedAncestorId) || null;

  return (
    <div className="space-y-8 pb-16">
      {/* Banner */}
      <div className="bg-slate-950 border border-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1.5 max-w-xl relative z-10">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
              <Flame className="w-5 h-5 animate-pulse" />
            </span>
            <span className="font-sans text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/15 px-2.5 py-1 rounded-md">Memory Portal</span>
          </div>
          <h2 className="font-serif text-2xl font-black text-slate-100 tracking-tight">Remembered Ancestors</h2>
          <p className="font-sans text-xs text-slate-400 leading-relaxed">
            Honoring the paths cleared before us. Light a virtual candle in eternal remembrance, review milestones, and append heartfelt tributes to our collective memory wall.
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="relative z-10 px-5 py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-sans text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-lg hover:shadow-amber-500/10 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <PlusCircle className="w-4 h-4 text-slate-950" />
          <span>Add Ancestor Profile</span>
        </button>
      </div>

      {/* Grid: Ancestors Directory on Left, Memory Wall Detail on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Ancestors Directory */}
        <div className="lg:col-span-1 space-y-4">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
            <span>Ancestry Directory</span>
            <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full text-[9px] font-mono">{filteredAncestors.length} Profiles</span>
          </div>
          <div className="space-y-3">
            {filteredAncestors.map((anc) => {
              const isSelected = selectedAncestorId === anc.id;
              return (
                <div
                  key={anc.id}
                  onClick={() => setSelectedAncestorId(anc.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-3.5 relative overflow-hidden ${
                    isSelected
                      ? 'bg-slate-900 border-slate-900 text-slate-100 shadow-lg'
                      : 'bg-white border-slate-200/80 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-serif text-sm font-black tracking-tight">{anc.name}</h3>
                      <p className={`font-sans text-[10px] font-bold tracking-wide mt-0.5 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`}>{anc.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100/10">
                    <span className="font-mono font-bold text-slate-400">{anc.birthYear} – {anc.deathYear}</span>
                    <button
                      onClick={(e) => handleLightCandle(anc.id, e)}
                      className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/20 hover:border-amber-500/30 rounded-xl flex items-center gap-1 font-sans text-[9px] font-black uppercase transition-all hover:scale-105 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5 fill-amber-500 animate-pulse" />
                      <span>{anc.candleCount} lit</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredAncestors.length === 0 && (
              <div className="text-center py-12 bg-white border border-dashed border-slate-200 rounded-3xl p-6 text-slate-400">
                <AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <span className="font-sans text-xs font-semibold">No family ancestors match search filters.</span>
              </div>
            )}
          </div>
        </div>

        {/* Tribute Details Panel */}
        <div className="lg:col-span-2">
          {selectedAncestor ? (
            <div className="bg-white border border-outline-variant/30 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              
              {/* Header */}
              <div className="border-b border-slate-100 pb-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl font-black text-slate-900 leading-none">{selectedAncestor.name}</h3>
                    <p className="font-sans text-xs text-amber-600 font-extrabold mt-1.5">{selectedAncestor.role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                      {selectedAncestor.birthYear} – {selectedAncestor.deathYear}
                    </span>
                    <button
                      onClick={(e) => handleLightCandle(selectedAncestor.id, e)}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-sans text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer hover:scale-105"
                    >
                      <Flame className="w-4 h-4 text-amber-400 animate-pulse fill-amber-400" />
                      <span>Light Tribute Candle ({selectedAncestor.candleCount})</span>
                    </button>
                  </div>
                </div>

                <div className="bg-amber-50/50 border border-amber-200/40 p-4 rounded-2xl italic font-serif text-xs text-amber-900 leading-relaxed text-center relative">
                  <span className="absolute left-2 top-0 font-serif text-3xl text-amber-300 pointer-events-none">“</span>
                  "{selectedAncestor.quote}"
                  <span className="absolute right-2 bottom-0 font-serif text-3xl text-amber-300 pointer-events-none">”</span>
                </div>
              </div>

              {/* Biography Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-slate-700">
                  <BookOpen className="w-4 h-4 text-slate-400" />
                  <h4 className="font-sans text-xs font-black uppercase tracking-wider">Biography</h4>
                </div>
                <p className="font-sans text-xs text-slate-600 leading-relaxed">{selectedAncestor.bio}</p>
              </div>

              {/* Achievements list */}
              {selectedAncestor.achievements && selectedAncestor.achievements.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Award className="w-4 h-4 text-slate-400" />
                    <h4 className="font-sans text-xs font-black uppercase tracking-wider">Key Family Contributions</h4>
                  </div>
                  <ul className="space-y-2 text-xs font-semibold text-slate-600 list-disc list-inside">
                    {selectedAncestor.achievements.map((ach, i) => (
                      <li key={i} className="leading-relaxed">{ach}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Tributes Section */}
              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div className="flex items-center gap-2 text-slate-700">
                  <MessageCircle className="w-4 h-4 text-slate-400" />
                  <h4 className="font-sans text-xs font-black uppercase tracking-wider">Tributes Wall ({selectedAncestor.tributes.length})</h4>
                </div>

                <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
                  {selectedAncestor.tributes.map((trib) => (
                    <div key={trib.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{trib.author}</span>
                        <span className="text-[9px] text-slate-400">{trib.date}</span>
                      </div>
                      <p className="text-slate-600 font-medium italic leading-relaxed">"{trib.text}"</p>
                    </div>
                  ))}

                  {selectedAncestor.tributes.length === 0 && (
                    <div className="text-center py-6 text-slate-400 text-xs font-medium bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl p-4">
                      No tributes posted yet. Be the first to leave a warm thought.
                    </div>
                  )}
                </div>

                {/* Add Tribute Form */}
                <form onSubmit={handleAddTribute} className="space-y-3 pt-2">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      placeholder="Your Name"
                      value={newTributeAuthor}
                      onChange={(e) => setNewTributeAuthor(e.target.value)}
                      className="w-1/3 bg-slate-50 border border-slate-200/80 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-medium outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Write a loving tribute, memory, or prayer..."
                      value={newTribute}
                      onChange={(e) => setNewTribute(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200/80 focus:border-amber-400 rounded-xl px-4 py-2 text-xs font-medium outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-bold rounded-xl cursor-pointer transition-all shrink-0 flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5 text-amber-400" />
                      <span>Post</span>
                    </button>
                  </div>
                </form>
              </div>

            </div>
          ) : (
            <div className="text-center py-20 bg-white border border-slate-200 rounded-3xl p-8 text-slate-400 space-y-4 max-w-lg mx-auto mt-6">
              <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto border border-amber-200/40">
                <Flame className="w-8 h-8 text-amber-500 animate-pulse fill-amber-500/20" />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-800">No Remembered Ancestors Yet</h3>
              <p className="font-sans text-xs leading-relaxed text-slate-500">
                The memorial registry is currently empty. Begin documenting your family elders and ancestors to preserve their memory, share their life quotes, and light virtual remembrance candles.
              </p>
              <button
                onClick={() => setIsAddOpen(true)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-sans text-xs font-bold rounded-xl inline-flex items-center gap-2 shadow transition-all cursor-pointer transform hover:-translate-y-0.5"
              >
                <PlusCircle className="w-4 h-4 text-amber-400" />
                <span>Add Your First Ancestor</span>
              </button>
            </div>
          )}
        </div>

      </div>

      {/* ADD ANCESTOR MODAL DIALOG */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh] my-4 animate-fade-in">
            
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-amber-500" />
                <h3 className="font-serif text-base font-bold text-gray-900">Add Ancestor Profile</h3>
              </div>
              <button 
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAncestor} className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-800">
              
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Ancestor Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Late Prasad Nimmagadda"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none"
                />
              </div>

              {/* Role/Relationship Label */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Role or Relation Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Beloved Father & Principal"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none"
                />
              </div>

              {/* Birth & Death Years */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Birth Year *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 1954"
                    value={formBirthYear}
                    onChange={(e) => setFormBirthYear(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Year of Passing *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 2018"
                    value={formDeathYear}
                    onChange={(e) => setFormDeathYear(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none"
                  />
                </div>
              </div>

              {/* Quote */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Inspirational Quote or Legacy Words</label>
                <input
                  type="text"
                  placeholder="e.g. Education is the light that guides us..."
                  value={formQuote}
                  onChange={(e) => setFormQuote(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none"
                />
              </div>

              {/* Biography */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Biography / Life Story</label>
                <textarea
                  rows={3}
                  placeholder="Describe their life, work, passions, and how they built up the family..."
                  value={formBio}
                  onChange={(e) => setFormBio(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none resize-none"
                />
              </div>

              {/* Achievements */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Key Achievements & Contributions (Comma-separated)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Served as Principal for 15 years, Donated village school land, Organic farming expert"
                  value={formAchievements}
                  onChange={(e) => setFormAchievements(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-0 outline-none resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl cursor-pointer transition-all text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-3 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold rounded-xl cursor-pointer transition-all text-center"
                >
                  Save Profile
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
