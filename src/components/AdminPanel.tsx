import { Plus, Trash2, Edit2, X, Check, Database, ChevronLeft, ChevronRight, Eye, Save, RotateCcw, Upload, Download, AlertCircle } from 'lucide-react';
import React, { useState, useMemo, useEffect } from 'react';
import { Question } from '../types';
import { LiquidButton, LiquidCard, LiquidLoadingOverlay, LiquidModal } from './LiquidUI';
import { INITIAL_QUESTIONS } from '../constants';
import { supabase } from '../lib/supabase';

interface AdminPanelProps {
  questions: Question[];
  setQuestions: (questions: Question[]) => void;
  onClose: () => void;
}

const ITEMS_PER_PAGE = 5;

export const AdminPanel: React.FC<AdminPanelProps> = ({ questions, setQuestions, onClose }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const [form, setForm] = useState<Partial<Question>>({
    text: '',
    options: ['', '', '', ''],
    correctAnswer: 0
  });

  // Fetch questions from Supabase on mount
  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setIsLoading(true);
    setLoadingAction('Sincronizando com Supabase...');
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        const mappedQuestions: Question[] = data.map(q => ({
          id: q.id,
          text: q.text,
          options: q.options,
          correctAnswer: q.correct_answer
        }));
        setQuestions(mappedQuestions);
      } else {
        // If no questions in DB, use initial ones
        setQuestions(INITIAL_QUESTIONS);
      }
    } catch (err) {
      console.error('Erro ao buscar questões:', err);
      // Fallback to local questions if Supabase fails
      setQuestions(INITIAL_QUESTIONS);
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const totalPages = Math.ceil(questions.length / ITEMS_PER_PAGE);
  const paginatedQuestions = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return questions.slice(start, start + ITEMS_PER_PAGE);
  }, [questions, currentPage]);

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
    if (!form.text || form.options?.some(o => !o)) return;
    
    setIsLoading(true);
    setLoadingAction(editingId ? 'Salvando no Supabase...' : 'Cadastrando no Supabase...');
    
    try {
      if (editingId) {
        const { error } = await supabase
          .from('questions')
          .update({
            text: form.text,
            options: form.options,
            correct_answer: form.correctAnswer
          })
          .eq('id', editingId);

        if (error) throw error;
        
        setQuestions(questions.map(q => q.id === editingId ? { ...q, ...form } as Question : q));
        setEditingId(null);
      } else {
        const newId = Date.now().toString();
        const { data, error } = await supabase
          .from('questions')
          .insert([{
            text: form.text,
            options: form.options,
            correct_answer: form.correctAnswer
          }])
          .select();

        if (error) throw error;

        const q: Question = {
          id: data[0].id,
          text: form.text!,
          options: form.options!,
          correctAnswer: form.correctAnswer!
        };
        setQuestions([...questions, q]);
      }
      setForm({ text: '', options: ['', '', '', ''], correctAnswer: 0 });
    } catch (err) {
      console.error('Erro ao salvar questão:', err);
      alert('Erro ao salvar no banco de dados. Verifique sua conexão.');
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta questão?')) return;

    setIsLoading(true);
    setLoadingAction('Excluindo do Supabase...');
    try {
      const { error } = await supabase
        .from('questions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setQuestions(questions.filter(q => q.id !== id));
      if (paginatedQuestions.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      }
    } catch (err) {
      console.error('Erro ao excluir questão:', err);
      alert('Erro ao excluir do banco de dados.');
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const handleRestoreDefaults = async () => {
    if (window.confirm('Isso irá substituir todas as questões no Supabase pelas questões padrão. Deseja continuar?')) {
      setIsLoading(true);
      setLoadingAction('Restaurando Banco de Dados...');
      try {
        // Delete all
        const { error: delError } = await supabase.from('questions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (delError) throw delError;

        // Insert defaults
        const toInsert = INITIAL_QUESTIONS.map(q => ({
          text: q.text,
          options: q.options,
          correct_answer: q.correctAnswer
        }));

        const { error: insError } = await supabase.from('questions').insert(toInsert);
        if (insError) throw insError;

        await fetchQuestions();
        setCurrentPage(1);
      } catch (err) {
        console.error('Erro ao restaurar padrões:', err);
        alert('Erro ao restaurar banco de dados.');
      } finally {
        setIsLoading(false);
        setLoadingAction('');
      }
    }
  };

  const handleImport = async () => {
    try {
      const data = JSON.parse(importText);
      if (!Array.isArray(data)) throw new Error('O formato deve ser um array de questões.');
      
      setIsLoading(true);
      setLoadingAction('Importando para Supabase...');
      
      const toInsert = data.map((q: any) => ({
        text: q.text,
        options: q.options,
        correct_answer: q.correctAnswer
      }));

      const { error } = await supabase.from('questions').insert(toInsert);
      if (error) throw error;

      await fetchQuestions();
      setShowImportModal(false);
      setImportText('');
      setImportError('');
      alert('Importação concluída com sucesso!');
    } catch (err: any) {
      setImportError(err.message || 'Erro ao processar JSON. Verifique o formato.');
    } finally {
      setIsLoading(false);
      setLoadingAction('');
    }
  };

  const startEdit = (q: Question) => {
    setEditingId(q.id);
    setForm({ ...q });
    setViewingId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 md:p-4 bg-dracula-bg/90 backdrop-blur-xl">
      <LiquidCard className="w-full max-w-5xl max-h-[95vh] flex flex-col p-4 md:p-8 border-dracula-purple/30 bg-dracula-bg shadow-2xl overflow-hidden relative">
        
        {/* Loading Overlay */}
        <LiquidLoadingOverlay isLoading={isLoading} actionName={loadingAction} />

        <div className="flex justify-between items-center mb-6 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-dracula-purple/10 border border-dracula-purple/20">
              <Database className="w-6 h-6 text-dracula-purple" />
            </div>
            <div>
              <h2 className="text-xl md:text-3xl font-black text-dracula-purple italic tracking-tighter uppercase leading-none">ÁREA ADMINISTRATIVA</h2>
              <p className="text-[10px] text-dracula-comment font-bold uppercase tracking-[0.2em] mt-1">Gerenciamento de Questões (Supabase)</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowImportModal(true)}
              className="p-3 rounded-2xl border border-dracula-blue/20 text-dracula-blue hover:bg-dracula-blue/10 transition-all flex items-center gap-2"
              title="Importar JSON"
            >
              <Upload className="w-5 h-5" />
              <span className="hidden md:inline text-[10px] font-black uppercase tracking-widest">Importar</span>
            </button>
            <LiquidButton onClick={onClose} className="p-2 border-dracula-red/20 hover:border-dracula-red group">
              <X className="w-6 h-6 text-dracula-red group-hover:scale-110 transition-transform" />
            </LiquidButton>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-8 pr-2 custom-scrollbar">
          {/* Form Section */}
          <div className="p-6 rounded-[2.5rem] bg-dracula-current/10 border border-dracula-purple/20 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Plus className="w-24 h-24 text-dracula-purple" />
            </div>
            
            <h3 className="text-xs font-black mb-6 text-dracula-purple uppercase tracking-widest flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-dracula-purple animate-pulse" />
              {editingId ? 'Editar Questão' : 'Nova Pergunta'}
            </h3>

            <div className="space-y-6 relative z-10">
              <div className="space-y-2">
                <label className="liquid-label text-dracula-purple/70">Enunciado da Questão</label>
                <textarea 
                  placeholder="Digite o enunciado bíblico com clareza..."
                  className="liquid-input min-h-[100px] py-4 resize-none"
                  value={form.text}
                  onChange={e => setForm({...form, text: e.target.value})}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {form.options?.map((opt, idx) => (
                  <div key={idx} className={`space-y-2 p-4 rounded-3xl border transition-all ${form.correctAnswer === idx ? 'bg-dracula-green/5 border-dracula-green/30' : 'bg-dracula-bg/50 border-dracula-purple/10'}`}>
                    <div className="flex justify-between items-center">
                      <label className="liquid-label mb-0 text-[10px]">Opção {String.fromCharCode(65 + idx)}</label>
                      <button 
                        onClick={() => setForm({...form, correctAnswer: idx})}
                        className={`flex items-center gap-2 px-3 py-1 rounded-full border transition-all ${form.correctAnswer === idx ? 'bg-dracula-green text-dracula-bg border-dracula-green' : 'border-dracula-comment/30 text-dracula-comment hover:border-dracula-green hover:text-dracula-green'}`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest">{form.correctAnswer === idx ? 'CORRETA' : 'MARCAR'}</span>
                        {form.correctAnswer === idx && <Check className="w-3 h-3" />}
                      </button>
                    </div>
                    <input 
                      type="text" 
                      placeholder={`Resposta ${idx + 1}`}
                      className="liquid-input bg-dracula-bg/40 border-none focus:ring-0"
                      value={opt}
                      onChange={e => {
                        const opts = [...(form.options || [])];
                        opts[idx] = e.target.value;
                        setForm({...form, options: opts});
                      }}
                    />
                  </div>
                ))}
              </div>
              
              <div className="flex gap-3">
                <LiquidButton 
                  onClick={handleSave} 
                  className="flex-1 py-5 flex items-center justify-center gap-3 font-black text-dracula-purple text-xl border-dracula-purple/30 hover:border-dracula-purple bg-dracula-purple/5 group"
                >
                  {editingId ? <Save className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                  <span className="group-hover:tracking-widest transition-all uppercase">{editingId ? 'SALVAR NO BANCO' : 'ADICIONAR AO BANCO'}</span>
                </LiquidButton>
                {editingId && (
                  <LiquidButton 
                    onClick={() => { setEditingId(null); setForm({ text: '', options: ['', '', '', ''], correctAnswer: 0 }); }}
                    className="px-6 border-dracula-red/20 text-dracula-red hover:bg-dracula-red/10"
                  >
                    <X className="w-6 h-6" />
                  </LiquidButton>
                )}
              </div>
            </div>
          </div>

          {/* List Section */}
          <div className="space-y-6">
            <div className="flex justify-between items-end px-2">
              <div>
                <h3 className="text-xs font-black text-dracula-comment uppercase tracking-[0.3em]">Banco de Dados</h3>
                <p className="text-[10px] text-dracula-purple/50 font-bold mt-1 uppercase">{questions.length} Questões Sincronizadas</p>
              </div>
              
              <div className="flex items-center gap-4">
                <button 
                  onClick={handleRestoreDefaults}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-dracula-yellow/20 text-dracula-yellow hover:bg-dracula-yellow/10 transition-all text-[10px] font-black uppercase tracking-widest"
                >
                  <RotateCcw className="w-4 h-4" />
                  Resetar Banco
                </button>

                {/* Pagination Controls */}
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
          </div>

          <div className="grid grid-cols-1 gap-4">
              {paginatedQuestions.map((q, i) => (
                <div 
                  key={q.id} 
                  className={`p-5 rounded-[2rem] bg-dracula-current/5 border transition-all group relative overflow-hidden ${viewingId === q.id ? 'border-dracula-purple ring-1 ring-dracula-purple/20' : 'border-dracula-purple/10 hover:border-dracula-purple/40'}`}
                >
                  <div className="flex justify-between items-start gap-4 relative z-10">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] font-black text-dracula-purple/40 uppercase tracking-widest">#{(currentPage - 1) * ITEMS_PER_PAGE + i + 1}</span>
                        <p className="font-bold text-dracula-foreground text-lg truncate group-hover:text-dracula-purple transition-colors">{q.text}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="text-[10px] text-dracula-comment uppercase tracking-widest font-black flex items-center gap-2">
                          <Check className="w-3 h-3 text-dracula-green" />
                          Resposta: <span className="text-dracula-green">{q.options[q.correctAnswer]}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button 
                        onClick={() => setViewingId(viewingId === q.id ? null : q.id)}
                        className="p-3 rounded-2xl border border-dracula-purple/10 text-dracula-purple hover:bg-dracula-purple/10 transition-all"
                        title="Ver Detalhes"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => startEdit(q)}
                        className="p-3 rounded-2xl border border-dracula-yellow/20 text-dracula-yellow hover:bg-dracula-yellow/10 transition-all"
                        title="Editar"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(q.id)}
                        className="p-3 rounded-2xl border border-dracula-red/20 text-dracula-red hover:bg-dracula-red/10 transition-all"
                        title="Excluir"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded View */}
                  {viewingId === q.id && (
                    <div className="mt-6 pt-6 border-t border-dracula-purple/10 grid grid-cols-1 md:grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                      {q.options.map((opt, idx) => (
                        <div key={idx} className={`p-3 rounded-xl border flex items-center gap-3 ${idx === q.correctAnswer ? 'bg-dracula-green/10 border-dracula-green/30 text-dracula-green' : 'bg-dracula-bg/50 border-dracula-purple/5 text-dracula-comment'}`}>
                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black ${idx === q.correctAnswer ? 'bg-dracula-green text-dracula-bg' : 'bg-dracula-purple/10 text-dracula-purple'}`}>
                            {String.fromCharCode(65 + idx)}
                          </div>
                          <span className="text-sm font-medium">{opt}</span>
                          {idx === q.correctAnswer && <Check className="w-4 h-4 ml-auto" />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              {questions.length === 0 && (
                <div className="py-20 text-center space-y-4 opacity-30">
                  <Database className="w-16 h-16 mx-auto text-dracula-comment" />
                  <p className="text-xs font-black uppercase tracking-[0.4em] text-dracula-comment">Nenhuma questão encontrada</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </LiquidCard>

      {/* Import Modal */}
      <LiquidModal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setImportText('');
          setImportError('');
        }}
        title="Importar Questões (JSON)"
      >
        <div className="space-y-6 py-4">
          <div className="p-4 rounded-2xl bg-dracula-blue/10 border border-dracula-blue/20 flex gap-4 items-start">
            <AlertCircle className="w-6 h-6 text-dracula-blue shrink-0 mt-1" />
            <div className="space-y-1">
              <p className="text-xs font-black text-dracula-blue uppercase tracking-widest">Formato Esperado</p>
              <p className="text-[10px] text-dracula-comment leading-relaxed">
                Cole um array JSON contendo objetos com: <code className="text-dracula-pink">text</code>, <code className="text-dracula-pink">options</code> (array de 4 strings) e <code className="text-dracula-pink">correctAnswer</code> (0-3).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="liquid-label text-dracula-purple/70">JSON das Questões</label>
            <textarea 
              placeholder='[{"text": "Pergunta?", "options": ["A", "B", "C", "D"], "correctAnswer": 0}]'
              className="liquid-input min-h-[200px] py-4 font-mono text-[10px] resize-none"
              value={importText}
              onChange={e => setImportText(e.target.value)}
            />
            {importError && (
              <p className="text-dracula-red text-[10px] font-black uppercase tracking-widest mt-2 animate-pulse">
                {importError}
              </p>
            )}
          </div>

          <LiquidButton 
            onClick={handleImport}
            className="w-full py-4 text-sm font-black uppercase tracking-widest flex items-center justify-center gap-3"
          >
            <Download className="w-5 h-5" />
            Processar Importação
          </LiquidButton>
        </div>
      </LiquidModal>
    </div>
  );
};
