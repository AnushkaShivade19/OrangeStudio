import React, { useState } from 'react';
import { 
  Upload, Database, Settings, Split, Brain, 
  BarChart3, AlertCircle, Loader2, 
  FileSpreadsheet, TrendingUp, Info, ChevronRight, Zap,
  LayoutDashboard, ArrowRight
} from 'lucide-react';
import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer
} from 'recharts';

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
    setLoading(true);
    setError(null);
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
    } finally {
      setLoading(false);
    }
  };

  // --- WORKFLOW ACTIONS ---
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const data = await callApi('upload', fd, true);
    if (data) { 
      setDataset(data); 
      if (data.columnNames && data.columnNames.length > 0) {
        setTargetColumn(data.columnNames[data.columnNames.length - 1]);
      }
      setActiveStep(1); 
    }
  };

  const handleKaggleFetch = async () => {
    if (!kaggleSlug) {
      setError('Please enter a Kaggle slug');
      return;
    }
    const data = await callApi('kaggle-fetch', { slug: kaggleSlug });
    if (data) {
      setDataset(data);
      if (data.columnNames && data.columnNames.length > 0) {
        setTargetColumn(data.columnNames[data.columnNames.length - 1]);
      }
      setActiveStep(1);
    }
  };

  const handlePreprocess = async (method) => {
    if (!dataset) {
      setError('No dataset loaded');
      return;
    }
    const data = await callApi('preprocess', { data: dataset.fullData, method });
    if (data) setDataset(data);
  };

  const handleSplit = async () => {
    if (!dataset) {
      setError('No dataset loaded');
      return;
    }
    const data = await callApi('split', { data: dataset.fullData, test_size: testSize });
    if (data) { 
      setSplitData(data); 
      setActiveStep(3); 
    }
  };

  const handleTrain = async () => {
    if (!splitData) {
      setError('Please split data first');
      return;
    }
    if (!targetColumn) {
      setError('Please select a target column');
      return;
    }
    const data = await callApi('train', {
      train_data: splitData.train_data,
      test_data: splitData.test_data,
      target: targetColumn,
      task_type: taskType,
      model_type: selectedModel
    });
    if (data) { 
      setModelResults(data); 
      setActiveStep(4); 
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans overflow-hidden">
      {/* 1. GLOBAL HEADER */}
      <header className="h-16 bg-white border-b flex items-center justify-between px-8 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#f97316] rounded-xl shadow-lg shadow-orange-200">
            <Database className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">
            ORANGE <span className="text-[#f97316]">STUDIO</span>
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {loading && (
            <div className="flex items-center gap-2 px-3 py-1 bg-orange-50 text-orange-600 rounded-full text-xs font-bold animate-pulse">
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
        <aside className="w-[480px] bg-white border-r flex flex-col p-8 overflow-y-auto shrink-0 shadow-inner">
          {/* STEPPER UI */}
          <div className="flex items-center justify-between mb-12 relative">
            <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-100 -z-0" />
            {steps.map((s) => (
              <div key={s.id} className="flex flex-col items-center gap-2 relative z-10">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                  activeStep >= s.id 
                    ? 'bg-[#f97316] text-white shadow-xl shadow-orange-200 scale-110' 
                    : 'bg-white border-2 border-slate-100 text-slate-300'
                }`}>
                  <s.icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${
                  activeStep >= s.id ? 'text-[#f97316]' : 'text-slate-300'
                }`}>
                  {s.name}
                </span>
              </div>
            ))}
          </div>

          {/* DYNAMIC WORKFLOW PANELS */}
          <div className="flex-1 space-y-6">
            {/* Step 0: Ingest */}
            {activeStep === 0 && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4">
                <div className="p-8 bg-orange-50 rounded-3xl border-2 border-dashed border-orange-200 text-center group hover:bg-orange-100 transition-all cursor-pointer relative">
                  <Upload className="w-12 h-12 text-[#f97316] opacity-40 mx-auto mb-4 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-black text-[#f97316] mb-2 uppercase tracking-widest">Local Ingestion</p>
                  <p className="text-xs text-slate-400 mb-6 font-bold">CSV or XLSX supported</p>
                  <input 
                    type="file" 
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileUpload} 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                  />
                  <button className="px-8 py-3 bg-[#f97316] text-white rounded-2xl font-bold text-sm shadow-lg shadow-orange-100">
                    Browse Folders
                  </button>
                </div>
                
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
                  <span className="relative px-4 bg-white text-[10px] font-black text-slate-300 uppercase tracking-widest">OR USE KAGGLE</span>
                </div>

                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-4">
                  <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] tracking-widest uppercase">
                    <Database size={14}/> Dataset Slug
                  </div>
                  <div className="flex gap-2">
                    <input 
                      value={kaggleSlug} 
                      onChange={e => setKaggleSlug(e.target.value)} 
                      placeholder="username/slug" 
                      className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-orange-500 transition-all" 
                    />
                    <button 
                      onClick={handleKaggleFetch} 
                      className="px-6 bg-slate-800 text-white rounded-2xl font-bold text-sm hover:bg-black transition-colors"
                    >
                      Fetch
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 1: Preprocess */}
            {activeStep === 1 && (
              <div className="space-y-4 animate-in fade-in duration-500">
                <h2 className="text-xl font-black text-slate-800 mb-2">Preprocessing Node</h2>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-6">Clean and encode the data stream</p>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { id: 'label_encode', name: 'Label Encoder', color: 'bg-orange-500', desc: 'Convert Categories to Numerical' },
                    { id: 'standardize', name: 'Z-Score Scalar', color: 'bg-purple-500', desc: 'Mean=0, Std=1 Normalization' },
                    { id: 'drop_na', name: 'Filter Nulls', color: 'bg-red-500', desc: 'Remove rows with missing values' }
                  ].map(m => (
                    <button 
                      key={m.id} 
                      onClick={() => handlePreprocess(m.id)} 
                      className="group flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl hover:border-orange-500 hover:shadow-xl hover:shadow-orange-50 transition-all text-left"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-2xl ${m.color} flex items-center justify-center text-white shadow-lg`}>
                          <Settings size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-700 uppercase tracking-tight">{m.name}</p>
                          <p className="text-[10px] font-bold text-slate-400">{m.desc}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-200 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" />
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setActiveStep(2)} 
                  className="w-full mt-6 py-4 bg-[#1e293b] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2"
                >
                  Apply & Proceed <ArrowRight size={16}/>
                </button>
              </div>
            )}

            {/* Step 2: Split */}
            {activeStep === 2 && (
              <div className="space-y-8 animate-in slide-in-from-right-4">
                <h2 className="text-xl font-black text-slate-800">Sampler Node</h2>
                <div className="p-8 bg-slate-50 rounded-[40px] border border-slate-200 space-y-8">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Split Ratio</p>
                      <p className="text-3xl font-black text-slate-800">
                        {Math.round((1-testSize)*100)} <span className="text-slate-300">/</span> {Math.round(testSize*100)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-[#f97316] uppercase mb-1">Testing Set</p>
                      <p className="text-sm font-bold text-slate-600">
                        {dataset ? Math.round(dataset.rows * testSize) : 0} Samples
                      </p>
                    </div>
                  </div>
                  <input 
                    type="range" 
                    min="0.1" 
                    max="0.5" 
                    step="0.05" 
                    value={testSize} 
                    onChange={e => setTestSize(parseFloat(e.target.value))} 
                    className="w-full h-2 bg-orange-200 rounded-full appearance-none cursor-pointer accent-[#f97316]" 
                  />
                </div>
                <button 
                  onClick={handleSplit} 
                  className="w-full py-5 bg-[#f97316] text-white rounded-[32px] font-black shadow-2xl shadow-orange-100 flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
                >
                  <Split size={20} /> Perform Split
                </button>
              </div>
            )}

            {/* Step 3: Train */}
            {(activeStep === 3 || activeStep === 4) && (
              <div className="space-y-6 animate-in zoom-in-95">
                <h2 className="text-xl font-black text-slate-800">Model Node</h2>
                <div className="flex bg-slate-100 p-1.5 rounded-[20px] gap-1">
                  <button 
                    onClick={() => setTaskType('classification')} 
                    className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-[15px] transition-all ${
                      taskType === 'classification' ? 'bg-white text-[#f97316] shadow-md' : 'text-slate-400'
                    }`}
                  >
                    Classification
                  </button>
                  <button 
                    onClick={() => setTaskType('regression')} 
                    className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-[15px] transition-all ${
                      taskType === 'regression' ? 'bg-white text-[#f97316] shadow-md' : 'text-slate-400'
                    }`}
                  >
                    Regression
                  </button>
                </div>
                <div className="space-y-4">
                  <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Target Feature (Y)</label>
                    <select 
                      value={targetColumn} 
                      onChange={e => setTargetColumn(e.target.value)} 
                      className="w-full bg-transparent text-sm font-black text-slate-700 outline-none cursor-pointer"
                    >
                      {dataset?.columnNames?.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Algorithm selection</label>
                    <select 
                      value={selectedModel} 
                      onChange={e => setSelectedModel(e.target.value)} 
                      className="w-full bg-transparent text-sm font-black text-slate-700 outline-none cursor-pointer"
                    >
                      {taskType === 'classification' ? (
                        <>
                          <option value="logistic_regression">Logistic Regression</option>
                          <option value="decision_tree">Decision Tree</option>
                          <option value="random_forest">Random Forest</option>
                        </>
                      ) : (
                        <>
                          <option value="linear_regression">Linear Regression</option>
                          <option value="decision_tree">Decision Tree Regressor</option>
                          <option value="random_forest">Random Forest Regressor</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>
                <button 
                  onClick={handleTrain} 
                  className="w-full py-5 bg-[#f97316] text-white rounded-[32px] font-black shadow-2xl shadow-orange-100 flex items-center justify-center gap-3 group uppercase tracking-widest text-xs"
                >
                  <Zap size={20} className="group-hover:animate-bounce" /> Execute Pipeline
                </button>
              </div>
            )}
            
            {error && (
              <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3">
                <AlertCircle size={16} /> {error}
              </div>
            )}
          </div>
        </aside>

        {/* 3. RIGHT PANE: DATA INSPECTOR */}
        <main className="flex-1 bg-slate-50 p-10 overflow-y-auto">
          {!dataset ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-200">
              <LayoutDashboard size={80} className="mb-6 opacity-10" />
              <p className="text-xl font-black uppercase tracking-tighter opacity-20">Awaiting Connection Node</p>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto space-y-10 pb-20">
              
              {/* RESULTS VISUALIZATION */}
              {modelResults && (
                <div className="space-y-6 animate-in slide-in-from-top-6 duration-700">
                  <div className="flex items-center gap-2 text-[#f97316] font-black uppercase text-[10px] tracking-widest">
                    <TrendingUp size={16} /> Evaluation Output
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {Object.entries(modelResults.performance).map(([k, v]) => (
                      <div key={k} className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-1">{k}</p>
                        <p className="text-2xl font-black text-slate-800 tracking-tight">{v}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm">
                    <p className="font-black text-slate-800 mb-10 text-center uppercase tracking-[0.2em] text-xs">
                      Actual (X) vs. Predicted (Y) Correlation
                    </p>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer>
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis type="number" dataKey="x" name="Actual" stroke="#94a3b8" fontSize={10} axisLine={false} tickLine={false} />
                          <YAxis type="number" dataKey="y" name="Predicted" stroke="#94a3b8" fontSize={10} axisLine={false} tickLine={false} />
                          <Tooltip 
                            cursor={{ strokeDasharray: '3 3' }} 
                            contentStyle={{borderRadius:'20px', border:'none', boxShadow:'0 20px 25px -5px rgba(0,0,0,0.1)'}} 
                          />
                          <Scatter name="Data" data={modelResults.scatter_data} fill="#f97316" fillOpacity={0.5} />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* DATA INSPECTOR TOOLS */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Column Meta (df.info) */}
                <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3 mb-6 font-black text-slate-800 text-[10px] uppercase tracking-widest">
                    <Info className="text-[#f97316]" size={16} /> Column Profile
                  </div>
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-2 custom-scroll">
                    {dataset.info?.map(i => (
                      <div key={i.column} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl group hover:bg-orange-50 transition-colors">
                        <span className="text-[11px] font-black text-slate-600 truncate mr-2">{i.column}</span>
                        <span className="text-[8px] font-black text-white bg-slate-400 group-hover:bg-[#f97316] px-2 py-1 rounded-lg uppercase transition-colors">
                          {i.dtype}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sample Preview (Limited to 20) */}
                <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm lg:col-span-2">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3 font-black text-slate-800 text-[10px] uppercase tracking-widest">
                      <FileSpreadsheet className="text-green-500" size={16} /> Data View (Top 20)
                    </div>
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Stream Active</span>
                  </div>
                  <div className="overflow-x-auto border border-slate-50 rounded-3xl">
                    <table className="w-full text-[10px] text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-400 uppercase font-black">
                        <tr>
                          {dataset.columnNames?.map(c => (
                            <th key={c} className="p-4 whitespace-nowrap">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dataset.preview?.slice(0, 20).map((r, i) => (
                          <tr key={i} className="hover:bg-orange-50/20 transition-colors">
                            {dataset.columnNames?.map(c => (
                              <td key={c} className="p-4 text-slate-600 font-medium">
                                {String(r[c])}
                              </td>
                            ))}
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