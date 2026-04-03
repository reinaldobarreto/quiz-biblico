import { Plus, Trash2, Edit2, X, Check, Users, User, ChevronLeft, ChevronRight, Save, UserPlus, Users2 } from 'lucide-react';
import React, { useState, useMemo, useEffect } from 'react';
import { Participant, ParticipantType } from '../types';
import { LiquidButton, LiquidCard, LiquidLoadingOverlay } from './LiquidUI';
import { supabase } from '../lib/supabase';

interface ParticipantManagerProps {
  participants: Participant[];
  setParticipants: (participants: Participant[]) => void;
  onClose: () => void;
}

const ITEMS_PER_PAGE = 6;

export const ParticipantManager: React.FC<ParticipantManagerProps> = ({ participants, setParticipants, onClose }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState('');

  const [form, setForm] = useState<Partial<Participant>>({
    name: '',
    type: 'individual',
    members: []
  });
  const [newMember, setNewMember] = useState('');

  // Fetch participants from Supabase on mount
  useEffect(() => {
    fetchParticipants();
  }, []);

  const fetchParticipants = async () => {
    setIsLoading(true);
    setLoadingAction('Sincronizando Participantes...');
    try {
      const { data, error } = await supabase
        .from('participants')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const mapped: Participant[] = data.map(p => ({
          id: p.id,
          name: p.name,
          type: p.type as ParticipantType,
          members: p.members,
          createdAt: new Date(p.created_at).getTime()
        }));
        setParticipants(mapped);
      }
    } catch (err) {
      console.error('Erro ao buscar participantes:', err);
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const totalPages = Math.ceil(participants.length / ITEMS_PER_PAGE);
  const paginatedParticipants = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return participants.slice(start, start + ITEMS_PER_PAGE);
  }, [participants, currentPage]);

  const simulateLoading = (action: string, callback: () => void) => {
    setIsLoading(true);
    setLoadingAction(action);
    setTimeout(() => {
      callback();
      setIsLoading(false);
      setLoadingAction('');
    }, 800);
  };

  const handleSave = async () => {
    if (!form.name) return;
    if (form.type === 'group' && (!form.members || form.members.length === 0)) return;
    
    setIsLoading(true);
    setLoadingAction(editingId ? 'Atualizando no Supabase...' : 'Registrando no Supabase...');
    
    try {
      if (editingId) {
        const { error } = await supabase
          .from('participants')
          .update({
            name: form.name,
            type: form.type,
            members: form.type === 'group' ? form.members : null
          })
          .eq('id', editingId);

        if (error) throw error;
        
        setParticipants(participants.map(p => p.id === editingId ? { ...p, ...form } as Participant : p));
        setEditingId(null);
      } else {
        const { data, error } = await supabase
          .from('participants')
          .insert([{
            name: form.name,
            type: form.type,
            members: form.type === 'group' ? form.members : null
          }])
          .select();

        if (error) throw error;

        const p: Participant = {
          id: data[0].id,
          name: form.name!,
          type: form.type!,
          members: form.type === 'group' ? form.members : undefined,
          createdAt: Date.now()
        };
        setParticipants([p, ...participants]);
      }
      setForm({ name: '', type: 'individual', members: [] });
    } catch (err) {
      console.error('Erro ao salvar participante:', err);
      alert('Erro ao salvar no banco de dados.');
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remover este participante permanentemente?')) return;

    setIsLoading(true);
    setLoadingAction('Removendo do Supabase...');
    try {
      const { error } = await supabase
        .from('participants')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setParticipants(participants.filter(p => p.id !== id));
      if (paginatedParticipants.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      }
    } catch (err) {
      console.error('Erro ao excluir participante:', err);
      alert('Erro ao excluir do banco de dados.');
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const addMember = () => {
    if (!newMember.trim()) return;
    setForm({ ...form, members: [...(form.members || []), newMember.trim()] });
    setNewMember('');
  };

  const removeMember = (idx: number) => {
    const members = [...(form.members || [])];
    members.splice(idx, 1);
    setForm({ ...form, members });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 md:p-4 bg-dracula-bg/90 backdrop-blur-xl">
      <LiquidCard className="w-full max-w-5xl max-h-[95vh] flex flex-col p-4 md:p-8 border-dracula-purple/30 bg-dracula-bg shadow-2xl overflow-hidden relative">
        
        {/* Loading Overlay */}
        <LiquidLoadingOverlay isLoading={isLoading} actionName={loadingAction} />

        <div className="flex justify-between items-center mb-6 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-dracula-purple/10 border border-dracula-purple/20">
              <Users className="w-6 h-6 text-dracula-purple" />
            </div>
            <div>
              <h2 className="text-xl md:text-3xl font-black text-dracula-purple italic tracking-tighter uppercase leading-none">GESTÃO DE PARTICIPANTES</h2>
              <p className="text-[10px] text-dracula-comment font-bold uppercase tracking-[0.2em] mt-1">Individuais e Grupos</p>
            </div>
          </div>
          <LiquidButton onClick={onClose} className="p-2 border-dracula-red/20 hover:border-dracula-red group">
            <X className="w-6 h-6 text-dracula-red group-hover:scale-110 transition-transform" />
          </LiquidButton>
        </div>

        <div className="flex-1 overflow-y-auto space-y-8 pr-2 custom-scrollbar">
          {/* Form Section */}
          <div className="p-6 rounded-[2.5rem] bg-dracula-current/10 border border-dracula-purple/20 shadow-2xl relative overflow-hidden">
            <h3 className="text-xs font-black mb-6 text-dracula-purple uppercase tracking-widest flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-dracula-purple animate-pulse" />
              {editingId ? 'Editar Cadastro' : 'Novo Participante'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="liquid-label">Tipo de Participação</label>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setForm({...form, type: 'individual', members: []})}
                      className={`flex-1 py-4 rounded-2xl border flex items-center justify-center gap-2 transition-all ${form.type === 'individual' ? 'bg-dracula-purple text-dracula-bg border-dracula-purple' : 'bg-dracula-bg/50 border-dracula-purple/10 text-dracula-comment hover:border-dracula-purple/40'}`}
                    >
                      <User className="w-5 h-5" />
                      <span className="font-black text-xs uppercase tracking-widest">Individual</span>
                    </button>
                    <button 
                      onClick={() => setForm({...form, type: 'group'})}
                      className={`flex-1 py-4 rounded-2xl border flex items-center justify-center gap-2 transition-all ${form.type === 'group' ? 'bg-dracula-purple text-dracula-bg border-dracula-purple' : 'bg-dracula-bg/50 border-dracula-purple/10 text-dracula-comment hover:border-dracula-purple/40'}`}
                    >
                      <Users2 className="w-5 h-5" />
                      <span className="font-black text-xs uppercase tracking-widest">Grupo</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="liquid-label">{form.type === 'individual' ? 'Nome do Participante' : 'Nome do Grupo'}</label>
                  <input 
                    type="text" 
                    placeholder={form.type === 'individual' ? "Ex: João Silva" : "Ex: Jovens de Fé"}
                    className="liquid-input"
                    value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-6">
                {form.type === 'group' && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                    <label className="liquid-label">Integrantes do Grupo</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Nome do integrante..."
                        className="liquid-input py-3"
                        value={newMember}
                        onChange={e => setNewMember(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && addMember()}
                      />
                      <LiquidButton onClick={addMember} className="px-4 border-dracula-green/20 text-dracula-green">
                        <UserPlus className="w-5 h-5" />
                      </LiquidButton>
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-[120px] overflow-y-auto pr-2 custom-scrollbar">
                      {form.members?.map((m, idx) => (
                        <div key={idx} className="px-3 py-1.5 rounded-full bg-dracula-purple/10 border border-dracula-purple/20 flex items-center gap-2 group">
                          <span className="text-[10px] font-bold text-dracula-purple">{m}</span>
                          <button onClick={() => removeMember(idx)} className="text-dracula-red hover:scale-125 transition-transform">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      {(!form.members || form.members.length === 0) && (
                        <p className="text-[10px] text-dracula-comment italic">Adicione pelo menos um integrante...</p>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="flex items-end h-full">
                  <LiquidButton 
                    onClick={handleSave} 
                    className="w-full py-5 flex items-center justify-center gap-3 font-black text-dracula-purple text-xl border-dracula-purple/30 hover:border-dracula-purple bg-dracula-purple/5 group"
                  >
                    {editingId ? <Save className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                    <span className="group-hover:tracking-widest transition-all uppercase">{editingId ? 'SALVAR ALTERAÇÕES' : 'CADASTRAR'}</span>
                  </LiquidButton>
                </div>
              </div>
            </div>
          </div>

          {/* List Section */}
          <div className="space-y-6">
            <div className="flex justify-between items-end px-2">
              <div>
                <h3 className="text-xs font-black text-dracula-comment uppercase tracking-[0.3em]">Participantes Registrados</h3>
                <p className="text-[10px] text-dracula-purple/50 font-bold mt-1 uppercase">{participants.length} Registros no Supabase</p>
              </div>
              
              <div className="flex items-center gap-2">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className="p-2 rounded-xl border border-dracula-purple/10 disabled:opacity-20 hover:bg-dracula-purple/10 transition-all"
                >
                  <ChevronLeft className="w-5 h-5 text-dracula-purple" />
                </button>
                <span className="text-[10px] font-black text-dracula-purple px-3 py-2 rounded-xl bg-dracula-purple/5 border border-dracula-purple/10">
                  {currentPage} / {totalPages || 1}
                </span>
                <button 
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="p-2 rounded-xl border border-dracula-purple/10 disabled:opacity-20 hover:bg-dracula-purple/10 transition-all"
                >
                  <ChevronRight className="w-5 h-5 text-dracula-purple" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedParticipants.map((p) => (
                <div key={p.id} className="p-5 rounded-[2rem] bg-dracula-current/5 border border-dracula-purple/10 hover:border-dracula-purple/40 transition-all group relative overflow-hidden">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 rounded-2xl ${p.type === 'individual' ? 'bg-dracula-blue/10 text-dracula-blue' : 'bg-dracula-green/10 text-dracula-green'}`}>
                      {p.type === 'individual' ? <User className="w-5 h-5" /> : <Users2 className="w-5 h-5" />}
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => { setEditingId(p.id); setForm({...p}); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className="p-2 text-dracula-yellow hover:bg-dracula-yellow/10 rounded-lg transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(p.id)}
                        className="p-2 text-dracula-red hover:bg-dracula-red/10 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <h4 className="font-black text-dracula-foreground text-lg truncate uppercase italic tracking-tighter">{p.name}</h4>
                    <p className="text-[9px] text-dracula-comment font-black uppercase tracking-widest">{p.type === 'individual' ? 'PARTICIPANTE INDIVIDUAL' : `${p.members?.length} INTEGRANTES`}</p>
                  </div>

                  {p.type === 'group' && p.members && (
                    <div className="mt-4 pt-4 border-t border-dracula-purple/5 flex flex-wrap gap-1">
                      {p.members.slice(0, 3).map((m, i) => (
                        <span key={i} className="text-[8px] font-bold text-dracula-comment bg-dracula-bg/50 px-2 py-0.5 rounded-full">{m}</span>
                      ))}
                      {p.members.length > 3 && <span className="text-[8px] font-bold text-dracula-purple">+{p.members.length - 3}</span>}
                    </div>
                  )}
                </div>
              ))}
              
              {participants.length === 0 && (
                <div className="col-span-full py-20 text-center space-y-4 opacity-30">
                  <Users className="w-16 h-16 mx-auto text-dracula-comment" />
                  <p className="text-xs font-black uppercase tracking-[0.4em] text-dracula-comment">Nenhum participante cadastrado</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </LiquidCard>
    </div>
  );
};
