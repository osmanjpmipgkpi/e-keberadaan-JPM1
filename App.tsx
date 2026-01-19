
import React, { useState, useEffect } from 'react';
import { User, Briefcase, Settings, MapPin, Loader2, ShieldCheck, WifiOff, Database, Cloud, AlertCircle, CheckCircle2 } from 'lucide-react';
import { RekodKeberadaan, ViewMode } from './types.ts';
import Navbar from './components/Navbar.tsx';
import LecturerForm from './components/LecturerForm.tsx';
import KJDashboard from './components/KJDashboard.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import { excelService } from './services/excelService.ts';
import { GoogleGenAI } from "@google/genai";

const STORAGE_KEY = 'jpm_ipgkpi_records_v22_stable';
const LOGO_URL = "https://raw.githubusercontent.com/osman63760/photo/87d8065c929394aa216d6ccaf7eab120c79ad2bf/logo%20kampus%20IPG_Islam%20copy.png";

function App() {
  const [view, setView] = useState<ViewMode>(ViewMode.Lecturer);
  const [records, setRecords] = useState<RekodKeberadaan[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [analysis, setAnalysis] = useState<string>('');
  const [dataSource, setDataSource] = useState<string>('Memeriksa...');
  const [isCloudOnline, setIsCloudOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const initApp = async () => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try { setRecords(JSON.parse(saved)); } catch (e) { setRecords([]); }
      }
      await checkCloudAndRefresh();
      setIsInitializing(false);
    };
    
    initApp();

    const autoRefreshInterval = setInterval(() => {
      checkCloudAndRefresh();
    }, 60000);

    return () => clearInterval(autoRefreshInterval);
  }, []);

  useEffect(() => {
    if (records.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }
  }, [records]);

  const checkCloudAndRefresh = async () => {
    setIsRefreshing(true);
    try {
      const conn = await excelService.testCloudConnection();
      const online = conn.status === 'online';
      setIsCloudOnline(online);

      if (online) {
        const cloudData = await excelService.readRecords();
        if (cloudData) {
          setRecords(cloudData);
          setDataSource('Cloud (Live)');
        } else {
          setDataSource('Lokal (Ralat Data Cloud)');
        }
      } else {
        setDataSource('Lokal (Cloud Offline)');
      }
    } catch (error) {
      setIsCloudOnline(false);
      setDataSource('Lokal (Tiada Rangkaian)');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSubmitRecord = (newRecord: RekodKeberadaan) => {
    setRecords(prev => [newRecord, ...prev]);
  };

  const updateStatus = async (id: string, status: RekodKeberadaan['status'], ulasan: string = "") => {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, status, ulasanKJ: ulasan } : r));
    await excelService.updateStatus(id, status, ulasan);
  };

  const deleteRecord = async (id: string) => {
    if (window.confirm("Padam rekod ini secara kekal dari Cloud?")) {
      setRecords(prev => prev.filter(r => r.id !== id));
      await excelService.deleteRecord(id);
    }
  };

  const handleResetAll = () => {
    if (window.confirm("PADAM SEMUA? Tindakan ini hanya membersihkan storan peranti ini.")) {
      setRecords([]);
      localStorage.removeItem(STORAGE_KEY);
      setDataSource('Lokal (Dibersihkan)');
    }
  };

  const analyzeRecords = async () => {
    if (records.length === 0) {
      setAnalysis("Tiada rekod untuk dianalisis.");
      return;
    }
    setAnalysis("Sedang menjana rumusan AI...");
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Berikan rumusan ringkas pergerakan staf JPM: ${JSON.stringify(records.slice(0, 10))}. Fokus kepada trend dan keberadaan.`;
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      setAnalysis(response.text || "Gagal menjana analisis.");
    } catch (error) {
      setAnalysis("Ralat komunikasi AI.");
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-indigo-900 flex flex-col items-center justify-center p-6 text-white text-center">
         <div className="bg-white p-4 rounded-[2rem] mb-8 shadow-2xl animate-pulse">
            <img src={LOGO_URL} alt="Logo" className="h-20 w-auto" />
         </div>
         <Loader2 className="w-10 h-10 animate-spin text-indigo-300 mb-6" />
         <h1 className="text-3xl font-black tracking-tight mb-2 uppercase text-white tracking-[0.1em]">
           <span className="font-light opacity-80">e-Keberadaan</span> JPM
         </h1>
         <p className="text-indigo-200 text-[10px] font-bold uppercase tracking-[0.3em] opacity-60">Menghubungkan ke Google Cloud...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <Navbar currentView={view} setView={setView} />
      
      <main className="container mx-auto px-4 py-8 sm:py-14 max-w-6xl">
        {view === ViewMode.Lecturer ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <LecturerForm onSubmit={handleSubmitRecord} dataSource={dataSource} />
            </div>
            <div className="lg:col-span-7">
              <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
                <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center">
                    <div className={`w-2.5 h-2.5 rounded-full mr-3 shadow-lg ${isCloudOnline ? 'bg-green-500 shadow-green-200' : 'bg-red-500 shadow-red-200'}`}></div>
                    Keberadaan Hari Ini
                  </h3>
                  <div className="flex items-center gap-2">
                    {isRefreshing && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />}
                    <button onClick={checkCloudAndRefresh} className={`text-slate-400 hover:text-indigo-600 transition-colors ${isRefreshing ? 'animate-spin' : ''}`}>
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-slate-50 min-h-[400px]">
                  {records.length === 0 ? (
                    <div className="py-24 text-center">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                        <User className="w-8 h-8 text-slate-200" />
                      </div>
                      <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">Tiada rekod keberadaan hari ini</p>
                    </div>
                  ) : (
                    records.map(record => (
                      <div key={record.id} className="p-8 hover:bg-indigo-50/30 transition-all cursor-default group">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-black text-slate-800 text-lg leading-tight group-hover:text-indigo-700 transition-colors">{record.nama}</div>
                            <div className="text-[10px] font-bold text-indigo-500 mt-2 uppercase tracking-widest">{record.sebab}</div>
                            <div className="text-[10px] text-slate-400 mt-1 font-mono">{record.lokasi} • {record.tarikh}</div>
                          </div>
                          <div className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest border shadow-sm ${
                            record.status === 'Diluluskan' ? 'bg-green-50 text-green-700 border-green-200' :
                            record.status === 'Ditolak' ? 'bg-red-50 text-red-700 border-red-200' :
                            'bg-amber-100 text-amber-700 border-amber-200'
                          }`}>
                            {record.status}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : view === ViewMode.KJ ? (
          <KJDashboard 
            records={records} 
            updateStatus={updateStatus} 
            deleteRecord={deleteRecord}
            analyzeRecords={analyzeRecords}
            analysis={analysis}
            onRefresh={checkCloudAndRefresh}
            isRefreshing={isRefreshing}
          />
        ) : (
          <AdminPanel 
            records={records}
            onRefresh={checkCloudAndRefresh}
            isRefreshing={isRefreshing}
            onResetAll={handleResetAll}
            onRestoreRecords={(restored) => setRecords(restored)}
          />
        )}
      </main>

      <footer className="mt-12 text-center pb-12 space-y-4">
        <p className="text-[10px] text-slate-400 font-bold tracking-[0.2em] uppercase opacity-70">
          © 2026 JABATAN PENGAJIAN MELAYU IPGKPI
        </p>
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-[9px] font-black uppercase tracking-widest shadow-sm transition-all ${
          isCloudOnline 
            ? 'bg-green-50 border-green-100 text-green-600' 
            : 'bg-red-50 border-red-100 text-red-600'
        }`}>
           {isCloudOnline ? <Cloud className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
           Status Cloud: {dataSource}
           {isCloudOnline ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
        </div>
      </footer>
    </div>
  );
}

export default App;
