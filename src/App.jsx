import React, { useState, useEffect } from 'react';
import { 
  Upload, Database, Settings, Split, Brain, 
  BarChart3, AlertCircle, CheckCircle, Loader2, 
  FileText, TrendingUp, Info, ChevronRight, Zap,
  Table as TableIcon, LayoutDashboard, ArrowRight
} from 'lucide-react';
import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';

// Replace the old API_BASE line with this:
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';

const App = () => {
  // --- PIPELINE & UI STATE ---
  const [activeStep, setActiveStep] = useState(0);
  const [dataset, setDataset] = useState(null);
  const [splitData, setSplitData] = useState(null);
  const [modelResults, setModelResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Configuration States
  const [testSize, setTestSize] = useState(0.3);
  const [taskType, setTaskType] = useState('classification');
  const [selectedModel, setSelectedModel] = useState('logistic_regression');
  const [targetColumn, setTargetColumn] = useState('');
  const [kaggleSlug, setKaggleSlug] = useState('');

  const steps = [
    { id: 0, name: 'Upload', icon: Upload },
    { id: 1, name: 'Preprocess', icon: Settings },
    { id: 2, name: 'Split', icon: Split },
    { id: 3, name: 'Train', icon: Brain },
    { id: 4, name: 'Results', icon: BarChart3 }
  ];

  // --- API HANDLER ---
  const callApi = async (endpoint, body = null, isFile = false) => {
    setLoading(true); setError(null);
    try {
      const options = {
        method: 'POST',
        headers: isFile ? {} : { 'Content-Type': 'application/json' },
        body: isFile ? body : JSON.stringify(body)
      };
      const res = await fetch(`${API_BASE}/${endpoint}/`, options);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pipeline node failed');
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally { setLoading(false); }
  };

  // --- WORKFLOW ACTIONS ---
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData(); fd.append('file', file);
    const data = await callApi('upload', fd, true);
    if (data) { 
      setDataset(data); 
      setTargetColumn(data.columnNames[data.columnNames.length - 1]);
      setActiveStep(1); 
    }
  };

  const handleKaggleFetch = async () => {
    const data = await callApi('kaggle-fetch', { slug: kaggleSlug });
    if (data) { setDataset(data); setActiveStep(1); }
  };

  const handlePreprocess = async (method) => {
    const data = await callApi('preprocess', { data: dataset.fullData, method });
    if (data) setDataset(data);
  };

  const handleSplit = async () => {
    const data = await callApi('split', { data: dataset.fullData, test_size: testSize });
    if (data) { setSplitData(data); setActiveStep(3); }
  };

  const handleTrain = async () => {
    const data = await callApi('train', {
      train_data: splitData.train_data, test_data: splitData.test_data,
      target: targetColumn, task_type: taskType, model_type: selectedModel
    });
    if (data) { setModelResults(data); setActiveStep(4); }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans overflow-hidden">
      {/* 1. GLOBAL HEADER */}
      <header className="h-16 bg-white border-b flex items-center justify-between px-8 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-200">
            <Database className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">ORANGE <span className="text-blue-600">STUDIO</span></h1>
        </div>
        <div className="flex items-center gap-4">
          {loading && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-bold animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" /> Processing Node
            </div>
          )}
          {dataset && (
            <div className="flex items-center gap-2 text-xs font-bold px-4 py-2 bg-slate-100 text-slate-600 rounded-xl border border-slate-200">
              <FileSpreadsheet className="w-4 h-4 text-green-500" /> {dataset.fileName}
            </div>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* 2. LEFT PANE: STEPPER & CONTROLS */}
        <aside className="w-[480px] bg-white border-r flex flex-col p-8 overflow-y-auto">
          {/* STEPPER UI */}
          <div className="flex items-center justify-between mb-12 relative">
             <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-100 -z-0" />
            {steps.map((s, idx) => (
              <div key={s.id} className="flex flex-col items-center gap-2 relative z-10">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                  activeStep >= s.id ? 'bg-blue-600 text-white shadow-xl shadow-blue-200 scale-110' : 'bg-white border-2 border-slate-100 text-slate-300'
                }`}>
                  <s.icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${activeStep >= s.id ? 'text-blue-600' : 'text-slate-300'}`}>{s.name}</span>
              </div>
            ))}
          </div>

          {/* DYNAMIC WORKFLOW PANELS */}
          <div className="flex-1">
            {activeStep === 0 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div className="p-8 bg-blue-50 rounded-3xl border-2 border-dashed border-blue-200 text-center group hover:bg-blue-100 transition-all cursor-pointer relative">
                  <Upload className="w-12 h-12 text-blue-400 mx-auto mb-4 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-black text-blue-700 mb-2">LOCAL FILE UPLOAD</p>
                  <p className="text-xs text-blue-500 mb-6">Drop CSV or Excel files here</p>
                  <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <button className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-blue-200">Browse Folders</button>
                </div>
                
                <div className="relative flex items-center justify-center">
                   <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
                   <span className="relative px-4 bg-white text-[10px] font-black text-slate-300 uppercase tracking-widest">OR USE KAGGLE HUB</span>
                </div>

                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-4">
                   <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] tracking-widest uppercase"><Database size={14}/> Dataset Slug</div>
                   <div className="flex gap-2">
                      <input value={kaggleSlug} onChange={e=>setKaggleSlug(e.target.value)} placeholder="username/dataset-name" className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                      <button onClick={handleKaggleFetch} className="px-6 bg-slate-800 text-white rounded-2xl font-bold text-sm hover:bg-black transition-colors">Fetch</button>
                   </div>
                </div>
              </div>
            )}

            {activeStep === 1 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                <h2 className="text-xl font-black text-slate-800 mb-2">Preprocessing Toolkit</h2>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-6">Select operations to apply to full dataset</p>
                
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { id: 'label_encode', name: 'Categorical Encoding', color: 'bg-orange-500', desc: 'Fix "String to Float" errors' },
                    { id: 'standardize', name: 'Z-Score Standardization', color: 'bg-purple-500', desc: 'Scale features to Mean=0' },
                    { id: 'impute_mean', name: 'Mean Imputation', color: 'bg-green-500', desc: 'Fill missing numeric values' },
                    { id: 'drop_na', name: 'Drop Missing Rows', color: 'bg-red-500', desc: 'Remove entries with nulls' }
                  ].map(m => (
                    <button key={m.id} onClick={() => handlePreprocess(m.id)} className="group flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl hover:border-blue-500 hover:shadow-xl hover:shadow-blue-50 transition-all text-left">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-2xl ${m.color} flex items-center justify-center text-white shadow-lg shadow-inherit`}><Settings size={18} /></div>
                        <div>
                          <p className="text-sm font-black text-slate-700">{m.name}</p>
                          <p className="text-[10px] font-bold text-slate-400">{m.desc}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-200 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                    </button>
                  ))}
                </div>
                <button onClick={() => setActiveStep(2)} className="w-full mt-6 py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-indigo-100 flex items-center justify-center gap-2">
                  Confirm & Continue <ArrowRight size={16}/>
                </button>
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-8 animate-in fade-in">
                <h2 className="text-xl font-black text-slate-800">Train–Test Split</h2>
                <div className="p-8 bg-slate-50 rounded-[40px] border border-slate-200 space-y-8">
                  <div className="flex justify-between items-end">
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Current Ratio</p>
                       <p className="text-3xl font-black text-slate-800">{Math.round((1-testSize)*100)} <span className="text-slate-300">/</span> {Math.round(testSize*100)}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-[10px] font-black text-blue-500 uppercase mb-1">Validation Set</p>
                       <p className="text-sm font-bold text-slate-600">{Math.round(dataset.rows * testSize)} Samples</p>
                    </div>
                  </div>
                  <input type="range" min="0.1" max="0.5" step="0.05" value={testSize} onChange={e=>setTestSize(parseFloat(e.target.value))} className="w-full h-3 bg-blue-200 rounded-full appearance-none cursor-pointer accent-blue-600" />
                </div>
                <button onClick={handleSplit} className="w-full py-5 bg-blue-600 text-white rounded-[32px] font-black shadow-2xl shadow-blue-200 flex items-center justify-center gap-3">
                  <Split size={20} /> Execute Split Operation
                </button>
              </div>
            )}

            {(activeStep === 3 || activeStep === 4) && (
              <div className="space-y-6 animate-in slide-in-from-left-4">
                <h2 className="text-xl font-black text-slate-800">Model Configuration</h2>
                <div className="flex bg-slate-100 p-1.5 rounded-[20px] gap-1">
                  <button onClick={()=>setTaskType('classification')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-[15px] transition-all ${taskType==='classification' ? 'bg-white text-blue-600 shadow-md':'text-slate-400'}`}>Classification</button>
                  <button onClick={()=>setTaskType('regression')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-[15px] transition-all ${taskType==='regression' ? 'bg-white text-blue-600 shadow-md':'text-slate-400'}`}>Regression</button>
                </div>
                <div className="space-y-4">
                   <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Target Feature (Y)</label>
                      <select value={targetColumn} onChange={e=>setTargetColumn(e.target.value)} className="w-full bg-transparent text-sm font-black text-slate-700 outline-none">
                        {dataset?.columnNames.map(c=><option key={c} value={c}>{c}</option>)}
                      </select>
                   </div>
                   <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Algorithm Selection</label>
                      <select value={selectedModel} onChange={e=>setSelectedModel(e.target.value)} className="w-full bg-transparent text-sm font-black text-slate-700 outline-none">
                        {taskType === 'classification' ? (
                          <><option value="logistic_regression">Logistic Regression</option><option value="decision_tree">Decision Tree</option><option value="random_forest">Random Forest</option></>
                        ) : (
                          <><option value="linear_regression">Linear Regression</option><option value="decision_tree">Decision Tree Regressor</option></>
                        )}
                      </select>
                   </div>
                </div>
                <button onClick={handleTrain} className="w-full py-5 bg-orange-500 text-white rounded-[32px] font-black shadow-2xl shadow-orange-100 flex items-center justify-center gap-3 group">
                   <Zap size={20} className="group-hover:animate-bounce" /> Train Machine Learning Model
                </button>
              </div>
            )}
            
            {error && (
              <div className="mt-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3">
                <AlertCircle size={16} /> {error}
              </div>
            )}
          </div>
        </aside>

        {/* 3. RIGHT PANE: DATA INSPECTOR (Requirement 1 & 5) */}
        <main className="flex-1 bg-slate-50 p-10 overflow-y-auto">
          {!dataset ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-200">
              <LayoutDashboard size={80} className="mb-6 opacity-10" />
              <p className="text-xl font-black uppercase tracking-tighter opacity-20">Waiting for Data Pipeline</p>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto space-y-10 pb-20">
              
              {/* PERFORMANCE DASHBOARD (Requirement 5) */}
              {modelResults && (
                <div className="space-y-6 animate-in zoom-in-95 duration-700">
                  <div className="flex items-center gap-2 text-blue-600 font-black uppercase text-[10px] tracking-widest"><TrendingUp size={16} /> Performance Evaluation</div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {Object.entries(modelResults.performance).map(([k, v]) => (
                      <div key={k} className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-1">{k}</p>
                        <p className="text-2xl font-black text-slate-800 tracking-tight">{v}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm">
                    <p className="font-black text-slate-800 mb-10 text-center uppercase tracking-widest text-xs">Actual vs. Predicted Reliability Plot</p>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer>
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis type="number" dataKey="x" name="Actual" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis type="number" dataKey="y" name="Predicted" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                          <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{borderRadius:'20px', border:'none', boxShadow:'0 20px 25px -5px rgba(0,0,0,0.1)'}} />
                          <Scatter name="Predictions" data={modelResults.scatter_data} fill="#3b82f6" fillOpacity={0.5} />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* DATA INSPECTOR GRID (Requirement 1) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* df.info Panel */}
                <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm lg:col-span-1">
                   <div className="flex items-center gap-3 mb-6 font-black text-slate-800 text-xs uppercase tracking-widest"><Info className="text-blue-500" size={16} /> Column Profile</div>
                   <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                      {dataset.info?.map(i => (
                        <div key={i.column} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl">
                           <span className="text-xs font-black text-slate-600 truncate mr-2">{i.column}</span>
                           <span className="text-[9px] font-black text-white bg-blue-400 px-2 py-1 rounded-lg uppercase">{i.dtype}</span>
                        </div>
                      ))}
                   </div>
                </div>

                {/* df.describe / Preview Panel */}
                <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm lg:col-span-2">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3 font-black text-slate-800 text-xs uppercase tracking-widest"><TrendingUp className="text-green-500" size={16} /> Sample Preview</div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Showing First 20 Samples</span>
                  </div>
                  <div className="overflow-x-auto border border-slate-100 rounded-3xl">
                    <table className="w-full text-[10px] text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-400 uppercase font-black">
                        <tr>{dataset.columnNames.map(c=><th key={c} className="p-4 whitespace-nowrap">{c}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dataset.preview?.slice(0, 20).map((r, i) => (
                          <tr key={i} className="hover:bg-blue-50/30 transition-colors">
                            {dataset.columnNames.map(c=><td key={c} className="p-4 text-slate-600 font-medium">{String(r[c])}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;