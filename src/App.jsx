import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  deleteDoc,
  where
} from 'firebase/firestore';
import {
  Store,
  Users,
  TrendingUp,
  AlertTriangle,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  X,
  Camera,
  Calendar,
  Wallet,
  Receipt,
  CheckCircle2,
  FileText,
  BarChart3,
  Download,
  Search
} from 'lucide-react';

const firebaseConfig = {
  apiKey: "AIzaSyA54FM9Ljx1YZsZXwSAORSX5fHlrh4Yy6k",
  authDomain: "wartegkita.firebaseapp.com",
  projectId: "wartegkita",
  storageBucket: "wartegkita.firebasestorage.app",
  messagingSenderId: "10100757352",
  appId: "1:10100757352:web:90c0622d90f93583d3fcdd",
  measurementId: "G-R4D6VF61T9"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Upload foto asli WARTEG KITA ke repository GitHub di path public/login-bg.jpg
const LOGIN_BG_URL = '/login-bg.jpg';

const INITIAL_USERS = [
  { username: 'adminpusat', password: '12345', role: 'admin', name: 'Admin Pusat (Owner)', phone: '081200000001' },
  { username: 'hendra', password: '123', role: 'rekan', name: 'Hendra Wijaya', phone: '081200000002' },
  { username: 'siti', password: '123', role: 'rekan', name: 'Siti Aminah', phone: '081200000003' },
  { username: 'baharijaya', password: '123', role: 'warteg', name: 'Warteg Bahari Jaya', phone: '081211110001', rekanUsernames: ['hendra'] },
  { username: 'sumberrezeki', password: '123', role: 'warteg', name: 'Warteg Sumber Rezeki', phone: '081211110002', rekanUsernames: ['siti'] },
];

const MONTHS = [
  { value: 0, label: 'Januari', short: 'Jan' },
  { value: 1, label: 'Februari', short: 'Feb' },
  { value: 2, label: 'Maret', short: 'Mar' },
  { value: 3, label: 'April', short: 'Apr' },
  { value: 4, label: 'Mei', short: 'Mei' },
  { value: 5, label: 'Juni', short: 'Jun' },
  { value: 6, label: 'Juli', short: 'Jul' },
  { value: 7, label: 'Agustus', short: 'Agu' },
  { value: 8, label: 'September', short: 'Sep' },
  { value: 9, label: 'Oktober', short: 'Okt' },
  { value: 10, label: 'November', short: 'Nov' },
  { value: 11, label: 'Desember', short: 'Des' },
];

const MONTH_ALIASES = {
  jan: 0, januari: 0,
  feb: 1, februari: 1,
  mar: 2, maret: 2,
  apr: 3, april: 3,
  mei: 4,
  jun: 5, juni: 5,
  jul: 6, juli: 6,
  agu: 7, agus: 7, agustus: 7,
  sep: 8, sept: 8, september: 8,
  okt: 9, oktober: 9,
  nov: 10, november: 10,
  des: 11, desember: 11,
};

const getWartegRekanList = (warteg) => {
  if (Array.isArray(warteg?.rekanUsernames)) {
    return warteg.rekanUsernames.filter(Boolean);
  }
  if (warteg?.rekanUsername) {
    return [warteg.rekanUsername];
  }
  return [];
};

const getReportTunaiQris = (report) => {
  const hasTunai = report?.pendapatanTunai !== undefined && report?.pendapatanTunai !== null && report?.pendapatanTunai !== '';
  const hasQris = report?.pendapatanQris !== undefined && report?.pendapatanQris !== null && report?.pendapatanQris !== '';
  if (hasTunai || hasQris) {
    const tunai = Number(report?.pendapatanTunai) || 0;
    const qris = Number(report?.pendapatanQris) || 0;
    return { tunai, qris, totalKotor: tunai + qris };
  }
  const legacyKotor = Number(report?.pendapatanKotor) || 0;
  return { tunai: legacyKotor, qris: 0, totalKotor: legacyKotor };
};

const formatRp = (num) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(Number(num) || 0);
};

const formatShortRp = (num) => {
  const n = Number(num) || 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}rb`;
  return `${sign}${abs}`;
};

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const toIsoDateLocal = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const todayStr = () => toIsoDateLocal(new Date());

const daysAgoStr = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toIsoDateLocal(d);
};

const parseDateOnly = (dateInput) => {
  if (!dateInput) return null;
  const str = String(dateInput).split('T')[0];
  const parts = str.split('-');
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
  }
  const fallback = new Date(dateInput);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

const getWeekStartMonday = (dateObj) => {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 12, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
};

const parseSearchCriteria = (rawQuery) => {
  const q = String(rawQuery || '').toLowerCase().trim();
  if (!q) return null;

  let exactDateIso = null;
  const isoMatch = q.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  const dmyMatch = q.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);

  if (isoMatch) {
    exactDateIso = `${isoMatch[1]}-${String(isoMatch[2]).padStart(2, '0')}-${String(isoMatch[3]).padStart(2, '0')}`;
  } else if (dmyMatch) {
    exactDateIso = `${dmyMatch[3]}-${String(dmyMatch[2]).padStart(2, '0')}-${String(dmyMatch[1]).padStart(2, '0')}`;
  }

  let monthIndex = null;
  for (const [alias, idx] of Object.entries(MONTH_ALIASES)) {
    const regex = new RegExp(`\\b${alias}\\b`, 'i');
    if (regex.test(q)) {
      monthIndex = idx;
      break;
    }
  }

  const yearMatch = q.match(/\b(20\d{2})\b/);
  const yearFilter = yearMatch ? Number(yearMatch[1]) : null;

  const dayWithMonthMatch = q.match(
    /\b(\d{1,2})\s+(jan|januari|feb|februari|mar|maret|apr|april|mei|jun|juni|jul|juli|agu|agus|agustus|sep|sept|september|okt|oktober|nov|november|des|desember)\b/i
  );
  if (!exactDateIso && dayWithMonthMatch) {
    const dayNum = String(dayWithMonthMatch[1]).padStart(2, '0');
    const mIdx = MONTH_ALIASES[dayWithMonthMatch[2].toLowerCase()];
    const yr = yearFilter || new Date().getFullYear();
    if (mIdx !== undefined) {
      exactDateIso = `${yr}-${String(mIdx + 1).padStart(2, '0')}-${dayNum}`;
    }
  }

  const wantsIssues = /\b(masalah|rusak|kendala|kompor|bocor|perbaikan|komplain)\b/.test(q);
  const wantsFinance = /\b(keuangan|uang|pendapatan|kotor|bersih|tunai|qris|modal|bensin|operasional|listrik|sewa|biaya)\b/.test(q);

  const monthNamesPattern = Object.keys(MONTH_ALIASES).join('|');
  const cleanedTokens = q
    .replace(/\b(tanggal|tgl|bulan|tahun|data|laporan|keuangan|ringkasan|yang|pada|di|dan|atau|untuk|warteg|cabang)\b/g, ' ')
    .replace(/\b(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4}|20\d{2}|\d{1,2})\b/g, ' ')
    .replace(new RegExp(`\\b(${monthNamesPattern})\\b`, 'gi'), ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  return {
    raw: q,
    exactDateIso,
    monthIndex,
    yearFilter,
    wantsIssues,
    wantsFinance,
    cleanedTokens,
  };
};

const compressImage = (file, maxWidth = 800, quality = 0.6) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = maxWidth / img.width;
        canvas.width = img.width > maxWidth ? maxWidth : img.width;
        canvas.height = img.width > maxWidth ? img.height * scale : img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
    };
  });

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('wartegkita_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [users, setUsers] = useState([]);
  const [dailyReports, setDailyReports] = useState([]);
  const [opExpenses, setOpExpenses] = useState([]);
  const [issues, setIssues] = useState([]);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const nowDate = new Date();
  const [periodMode, setPeriodMode] = useState('minggu');
  const [weekStart, setWeekStart] = useState(() => daysAgoStr(6));
  const [weekEnd, setWeekEnd] = useState(() => todayStr());
  const [selectedMonth, setSelectedMonth] = useState(() => nowDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(() => nowDate.getFullYear());

  const [summaryWartegFilter, setSummaryWartegFilter] = useState('ALL');
  const [dailyWartegFilter, setDailyWartegFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [chartGranularity, setChartGranularity] = useState('hari');
  const [chartYear, setChartYear] = useState(() => nowDate.getFullYear());

  const [editingDaily, setEditingDaily] = useState(null);
  const [editDDate, setEditDDate] = useState('');
  const [editDTunai, setEditDTunai] = useState('');
  const [editDQris, setEditDQris] = useState('');
  const [editDModal, setEditDModal] = useState('');
  const [editDBensin, setEditDBensin] = useState('');
  const [editDLain, setEditDLain] = useState('');
  const [editDCatatanLain, setEditDCatatanLain] = useState('');

  const [editingOp, setEditingOp] = useState(null);
  const [editOpWarteg, setEditOpWarteg] = useState('');
  const [editOpDate, setEditOpDate] = useState('');
  const [editOpCategory, setEditOpCategory] = useState('Listrik');
  const [editOpAmount, setEditOpAmount] = useState('');
  const [editOpNote, setEditOpNote] = useState('');

  useEffect(() => {
    const seedIfEmpty = async () => {
      const snap = await getDocs(collection(db, 'users'));
      if (snap.empty) {
        for (const u of INITIAL_USERS) {
          await setDoc(doc(db, 'users', u.username), u);
        }
      }
    };
    seedIfEmpty();
  }, []);

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubDaily = onSnapshot(
      query(collection(db, 'daily_reports'), orderBy('date', 'desc')),
      (snap) => {
        setDailyReports(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );
    const unsubOp = onSnapshot(
      query(collection(db, 'operational_expenses'), orderBy('date', 'desc')),
      (snap) => {
        setOpExpenses(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );
    const unsubIssues = onSnapshot(
      query(collection(db, 'issues'), orderBy('createdAt', 'desc')),
      (snap) => {
        setIssues(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );
    return () => {
      unsubUsers();
      unsubDaily();
      unsubOp();
      unsubIssues();
    };
  }, []);

  const rekanUsers = useMemo(
    () => users.filter((u) => u.role === 'rekan'),
    [users]
  );

  const rekanNameMap = useMemo(() => {
    const map = {};
    for (const r of rekanUsers) {
      map[r.username] = r.name;
    }
    return map;
  }, [rekanUsers]);

  const availableYears = useMemo(() => {
    const years = new Set([new Date().getFullYear()]);
    for (const r of dailyReports) {
      const d = parseDateOnly(r.date);
      if (d) years.add(d.getFullYear());
    }
    for (const e of opExpenses) {
      const d = parseDateOnly(e.date);
      if (d) years.add(d.getFullYear());
    }
    for (const i of issues) {
      const d = parseDateOnly(i.createdAt);
      if (d) years.add(d.getFullYear());
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [dailyReports, opExpenses, issues]);

  const handleLogin = (e) => {
    e.preventDefault();
    const uname = loginUsername.trim().toLowerCase();
    const found = users.find((u) => u.username.toLowerCase() === uname && u.password === loginPassword);
    if (found) {
      setCurrentUser(found);
      localStorage.setItem('wartegkita_user', JSON.stringify(found));
      setLoginError('');
      setSummaryWartegFilter('ALL');
      setDailyWartegFilter('ALL');
      setSearchQuery('');
      setActiveTab(found.role === 'warteg' ? 'input_harian' : 'dashboard');
    } else {
      setLoginError('Username atau password salah.');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('wartegkita_user');
    setLoginUsername('');
    setLoginPassword('');
    setEditingDaily(null);
    setEditingOp(null);
    setSummaryWartegFilter('ALL');
    setDailyWartegFilter('ALL');
    setSearchQuery('');
  };

  const allowedWartegs = useMemo(() => {
    const allWartegs = users.filter((u) => u.role === 'warteg');
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return allWartegs;
    if (currentUser.role === 'rekan') {
      return allWartegs.filter((w) => getWartegRekanList(w).includes(currentUser.username));
    }
    return allWartegs.filter((w) => w.username === currentUser.username);
  }, [users, currentUser]);

  useEffect(() => {
    if (
      summaryWartegFilter !== 'ALL' &&
      !allowedWartegs.some((w) => w.username === summaryWartegFilter)
    ) {
      setSummaryWartegFilter('ALL');
    }
    if (
      dailyWartegFilter !== 'ALL' &&
      !allowedWartegs.some((w) => w.username === dailyWartegFilter)
    ) {
      setDailyWartegFilter('ALL');
    }
  }, [allowedWartegs, summaryWartegFilter, dailyWartegFilter]);

  const showSummaryWartegFilter =
    currentUser &&
    (currentUser.role === 'admin' ||
      (currentUser.role === 'rekan' && allowedWartegs.length > 1));

  const summaryTargetUsernames = useMemo(() => {
    const base = allowedWartegs.map((w) => w.username);
    if (!showSummaryWartegFilter || summaryWartegFilter === 'ALL') return base;
    return base.includes(summaryWartegFilter) ? [summaryWartegFilter] : [];
  }, [allowedWartegs, showSummaryWartegFilter, summaryWartegFilter]);

  const summaryWartegLabel = useMemo(() => {
    if (!currentUser) return '';
    if (currentUser.role === 'warteg') return currentUser.name;
    if (showSummaryWartegFilter && summaryWartegFilter !== 'ALL') {
      return allowedWartegs.find((w) => w.username === summaryWartegFilter)?.name || summaryWartegFilter;
    }
    return currentUser.role === 'admin' ? 'seluruh cabang warteg' : 'seluruh cabang yang dipegang';
  }, [currentUser, showSummaryWartegFilter, summaryWartegFilter, allowedWartegs]);

  const summaryDaily = useMemo(
    () => dailyReports.filter((r) => summaryTargetUsernames.includes(r.wartegUsername)),
    [dailyReports, summaryTargetUsernames]
  );

  const summaryOp = useMemo(
    () => opExpenses.filter((e) => summaryTargetUsernames.includes(e.wartegUsername)),
    [opExpenses, summaryTargetUsernames]
  );

  const summaryIssues = useMemo(
    () => issues.filter((i) => summaryTargetUsernames.includes(i.wartegUsername)),
    [issues, summaryTargetUsernames]
  );

  const searchResult = useMemo(() => {
    const criteria = parseSearchCriteria(searchQuery);
    if (!criteria) return null;

    const matchesDateOrMonth = (dateVal) => {
      const dt = parseDateOnly(dateVal);
      if (!dt) return false;
      const iso = toIsoDateLocal(dt);
      if (criteria.exactDateIso && iso !== criteria.exactDateIso) return false;
      if (criteria.monthIndex !== null && dt.getMonth() !== criteria.monthIndex) return false;
      if (criteria.yearFilter !== null && dt.getFullYear() !== criteria.yearFilter) return false;
      return true;
    };

    const matchesTextTokens = (haystack) => {
      if (!criteria.cleanedTokens.length) return true;
      const text = String(haystack || '').toLowerCase();
      return criteria.cleanedTokens.every((tok) => text.includes(tok));
    };

    const matchedDaily = summaryDaily.filter((r) => {
      const dateOk = matchesDateOrMonth(r.date);
      const textOk = matchesTextTokens(`${r.wartegName || ''} ${r.catatanLain || ''} ${r.date || ''}`);
      return dateOk && textOk;
    });

    const matchedOp = summaryOp.filter((e) => {
      const dateOk = matchesDateOrMonth(e.date);
      const textOk = matchesTextTokens(`${e.wartegName || ''} ${e.category || ''} ${e.note || ''} ${e.date || ''}`);
      return dateOk && textOk;
    });

    const matchedIssues = summaryIssues.filter((i) => {
      const dateOk = matchesDateOrMonth(i.createdAt);
      const textOk = matchesTextTokens(
        `${i.wartegName || ''} ${i.title || ''} ${i.description || ''} ${i.reportedBy || ''} ${i.resolutionNote || ''}`
      );
      return dateOk && textOk;
    });

    const totalTunai = matchedDaily.reduce((s, r) => s + getReportTunaiQris(r).tunai, 0);
    const totalQris = matchedDaily.reduce((s, r) => s + getReportTunaiQris(r).qris, 0);
    const totalKotor = totalTunai + totalQris;
    const totalModal = matchedDaily.reduce((s, r) => s + Number(r.modal || 0), 0);
    const totalBensin = matchedDaily.reduce((s, r) => s + Number(r.bensin || 0), 0);
    const totalLain = matchedDaily.reduce((s, r) => s + Number(r.pengeluaranLain || 0), 0);
    const totalOp = matchedOp.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalBersih = totalKotor - totalModal - totalBensin - totalLain - totalOp;

    const hasFinanceData = matchedDaily.length > 0 || matchedOp.length > 0;

    return {
      criteria,
      matchedDaily,
      matchedOp,
      matchedIssues,
      hasFinanceData,
      finance: {
        totalTunai,
        totalQris,
        totalKotor,
        totalPengeluaran: totalModal + totalBensin + totalLain + totalOp,
        totalBersih,
      },
    };
  }, [searchQuery, summaryDaily, summaryOp, summaryIssues]);

  const allowedUsernames = useMemo(() => allowedWartegs.map((w) => w.username), [allowedWartegs]);

  const filteredDaily = useMemo(() => {
    const base = dailyReports.filter((r) => allowedUsernames.includes(r.wartegUsername));
    if (currentUser?.role === 'admin' && dailyWartegFilter !== 'ALL') {
      return base.filter((r) => r.wartegUsername === dailyWartegFilter);
    }
    return base;
  }, [dailyReports, allowedUsernames, currentUser, dailyWartegFilter]);

  const handleStartEditDaily = (report) => {
    if (currentUser?.role !== 'admin') return;
    const { tunai, qris } = getReportTunaiQris(report);
    setEditingDaily(report);
    setEditDDate(report.date || todayStr());
    setEditDTunai(String(tunai));
    setEditDQris(String(qris));
    setEditDModal(String(report.modal ?? 0));
    setEditDBensin(String(report.bensin ?? 0));
    setEditDLain(String(report.pengeluaranLain ?? 0));
    setEditDCatatanLain(report.catatanLain || '');
  };

  const handleUpdateDaily = async (e) => {
    e.preventDefault();
    if (!editingDaily || currentUser?.role !== 'admin') return;

    const tunai = Number(editDTunai) || 0;
    const qris = Number(editDQris) || 0;
    const kotor = tunai + qris;
    const modal = Number(editDModal) || 0;
    const bensin = Number(editDBensin) || 0;
    const lain = Number(editDLain) || 0;
    const bersih = kotor - modal - bensin - lain;

    await updateDoc(doc(db, 'daily_reports', editingDaily.id), {
      date: editDDate,
      pendapatanTunai: tunai,
      pendapatanQris: qris,
      pendapatanKotor: kotor,
      modal,
      bensin,
      pengeluaranLain: lain,
      catatanLain: editDCatatanLain.trim(),
      pendapatanBersih: bersih,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser.name
    });

    setEditingDaily(null);
    alert('Laporan harian berhasil diperbarui!');
  };

  const handleExportDailyExcel = () => {
    if (currentUser?.role !== 'admin') return;

    const headers = [
      'Tanggal',
      'Warteg',
      'Tunai',
      'QRIS',
      'Kotor',
      'Modal',
      'Bensin',
      'Lain-lain',
      'Catatan',
      'Bersih'
    ];
    const rowsHtml = filteredDaily
      .map((r) => {
        const { tunai, qris, totalKotor } = getReportTunaiQris(r);
        return `
          <tr>
            <td>${escapeHtml(r.date || '')}</td>
            <td>${escapeHtml(r.wartegName || '')}</td>
            <td>${tunai}</td>
            <td>${qris}</td>
            <td>${totalKotor}</td>
            <td>${Number(r.modal || 0)}</td>
            <td>${Number(r.bensin || 0)}</td>
            <td>${Number(r.pengeluaranLain || 0)}</td>
            <td>${escapeHtml(r.catatanLain || '-')}</td>
            <td>${Number(r.pendapatanBersih || 0)}</td>
          </tr>
        `;
      })
      .join('');

    const htmlTable = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="UTF-8" />
        </head>
        <body>
          <table border="1">
            <thead>
              <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlTable], {
      type: 'application/vnd.ms-excel;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix = dailyWartegFilter !== 'ALL' ? `-${dailyWartegFilter}` : '';
    link.download = `laporan-harian-wartegkita${suffix}-${todayStr()}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredOp = useMemo(
    () => opExpenses.filter((e) => allowedUsernames.includes(e.wartegUsername)),
    [opExpenses, allowedUsernames]
  );

  const handleStartEditOp = (exp) => {
    if (currentUser?.role !== 'admin') return;
    setEditingOp(exp);
    setEditOpWarteg(exp.wartegUsername || '');
    setEditOpDate(exp.date || todayStr());
    setEditOpCategory(exp.category || 'Listrik');
    setEditOpAmount(String(exp.amount ?? 0));
    setEditOpNote(exp.note || '');
  };

  const handleUpdateOp = async (e) => {
    e.preventDefault();
    if (!editingOp || currentUser?.role !== 'admin') return;
    const target = users.find((u) => u.username === editOpWarteg);
    if (!target) return alert('Pilih cabang warteg dulu');

    await updateDoc(doc(db, 'operational_expenses', editingOp.id), {
      wartegUsername: target.username,
      wartegName: target.name,
      date: editOpDate,
      category: editOpCategory,
      amount: Math.max(0, Number(editOpAmount) || 0),
      note: editOpNote.trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser.name
    });

    setEditingOp(null);
    alert('Biaya operasional berhasil diperbarui!');
  };

  const filteredIssues = useMemo(
    () => issues.filter((i) => allowedUsernames.includes(i.wartegUsername)),
    [issues, allowedUsernames]
  );

  const isDateInSelectedPeriod = (dateVal) => {
    const dt = parseDateOnly(dateVal);
    if (!dt) return false;

    if (periodMode === 'minggu') {
      const start = parseDateOnly(weekStart);
      const end = parseDateOnly(weekEnd);
      if (!start && !end) return true;
      const minBound = start && end ? (start <= end ? start : end) : start || end;
      const maxBound = start && end ? (start <= end ? end : start) : start || end;
      const startDay = new Date(minBound.getFullYear(), minBound.getMonth(), minBound.getDate(), 0, 0, 0);
      const endDay = new Date(maxBound.getFullYear(), maxBound.getMonth(), maxBound.getDate(), 23, 59, 59);
      return dt >= startDay && dt <= endDay;
    }

    if (periodMode === 'bulan') {
      return dt.getMonth() === Number(selectedMonth) && dt.getFullYear() === Number(selectedYear);
    }

    return dt.getFullYear() === Number(selectedYear);
  };

  const periodLabelText = useMemo(() => {
    if (periodMode === 'minggu') {
      return `Mingguan (${weekStart || '-'} s/d ${weekEnd || '-'})`;
    }
    if (periodMode === 'bulan') {
      const bln = MONTHS.find((m) => m.value === Number(selectedMonth))?.label || '';
      return `Bulanan (${bln} ${selectedYear})`;
    }
    return `Tahunan (${selectedYear})`;
  }, [periodMode, weekStart, weekEnd, selectedMonth, selectedYear]);

  const summaryByPeriod = useMemo(() => {
    const periodDaily = summaryDaily.filter((r) => isDateInSelectedPeriod(r.date));
    const periodOp = summaryOp.filter((e) => isDateInSelectedPeriod(e.date));
    const periodConfirmedRepair = summaryIssues.filter(
      (i) => i.status === 'confirmed' && isDateInSelectedPeriod(i.confirmedAt || i.createdAt)
    );

    const totalTunai = periodDaily.reduce((s, r) => s + getReportTunaiQris(r).tunai, 0);
    const totalQris = periodDaily.reduce((s, r) => s + getReportTunaiQris(r).qris, 0);
    const totalKotor = totalTunai + totalQris;
    const totalModal = periodDaily.reduce((s, r) => s + Number(r.modal || 0), 0);
    const totalBensin = periodDaily.reduce((s, r) => s + Number(r.bensin || 0), 0);
    const totalLain = periodDaily.reduce((s, r) => s + Number(r.pengeluaranLain || 0), 0);
    const totalOp = periodOp.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalPerbaikan = periodConfirmedRepair.reduce((s, i) => s + Number(i.repairCost || 0), 0);
    const totalBersih = totalKotor - totalModal - totalBensin - totalLain - totalOp;

    return {
      totalTunai,
      totalQris,
      totalKotor,
      totalModal,
      totalBensin,
      totalLain,
      totalOp,
      totalPerbaikan,
      totalBersih
    };
  }, [summaryDaily, summaryOp, summaryIssues, periodMode, weekStart, weekEnd, selectedMonth, selectedYear]);

  const chartSeries = useMemo(() => {
    const buckets = new Map();

    const ensureBucket = (key, label, subLabel = '') => {
      if (!buckets.has(key)) {
        buckets.set(key, {
          key,
          label,
          subLabel,
          tunai: 0,
          qris: 0,
          kotor: 0,
          pengeluaran: 0,
          bersih: 0
        });
      }
      return buckets.get(key);
    };

    const getBucketInfo = (dateInput) => {
      const dt = parseDateOnly(dateInput);
      if (!dt) return null;

      if (chartGranularity === 'hari') {
        const iso = toIsoDateLocal(dt);
        return {
          key: iso,
          label: `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`,
          subLabel: iso
        };
      }

      if (chartGranularity === 'minggu') {
        const mon = getWeekStartMonday(dt);
        const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 12, 0, 0);
        const key = toIsoDateLocal(mon);
        return {
          key,
          label: `${String(mon.getDate()).padStart(2, '0')}/${String(mon.getMonth() + 1).padStart(2, '0')}`,
          subLabel: `Pek ${toIsoDateLocal(mon)} s/d ${toIsoDateLocal(sun)}`
        };
      }

      if (chartGranularity === 'bulan') {
        if (dt.getFullYear() !== Number(chartYear)) return null;
        const mIdx = dt.getMonth();
        const mInfo = MONTHS[mIdx];
        return {
          key: `${chartYear}-${String(mIdx + 1).padStart(2, '0')}`,
          label: mInfo?.short || `${mIdx + 1}`,
          subLabel: `${mInfo?.label || ''} ${chartYear}`
        };
      }

      const yr = dt.getFullYear();
      return {
        key: String(yr),
        label: String(yr),
        subLabel: `Tahun ${yr}`
      };
    };

    for (const r of summaryDaily) {
      const info = getBucketInfo(r.date);
      if (!info) continue;
      const b = ensureBucket(info.key, info.label, info.subLabel);
      const { tunai, qris, totalKotor } = getReportTunaiQris(r);
      const biayaHarian =
        Number(r.modal || 0) + Number(r.bensin || 0) + Number(r.pengeluaranLain || 0);
      b.tunai += tunai;
      b.qris += qris;
      b.kotor += totalKotor;
      b.pengeluaran += biayaHarian;
    }

    for (const e of summaryOp) {
      const info = getBucketInfo(e.date);
      if (!info) continue;
      const b = ensureBucket(info.key, info.label, info.subLabel);
      b.pengeluaran += Number(e.amount || 0);
    }

    let list = Array.from(buckets.values()).map((item) => ({
      ...item,
      bersih: item.kotor - item.pengeluaran
    }));

    list.sort((a, b) => a.key.localeCompare(b.key));

    if (chartGranularity === 'hari') {
      list = list.slice(-14);
    } else if (chartGranularity === 'minggu') {
      list = list.slice(-10);
    } else if (chartGranularity === 'bulan') {
      const fullMonths = MONTHS.map((m) => {
        const key = `${chartYear}-${String(m.value + 1).padStart(2, '0')}`;
        const existing = buckets.get(key);
        return (
          existing || {
            key,
            label: m.short,
            subLabel: `${m.label} ${chartYear}`,
            tunai: 0,
            qris: 0,
            kotor: 0,
            pengeluaran: 0,
            bersih: 0
          }
        );
      });
      list = fullMonths;
    }

    return list;
  }, [summaryDaily, summaryOp, chartGranularity, chartYear]);

  const chartMaxValue = useMemo(() => {
    const maxVal = chartSeries.reduce(
      (max, item) => Math.max(max, item.kotor, item.pengeluaran, Math.abs(item.bersih)),
      0
    );
    return maxVal > 0 ? maxVal : 1;
  }, [chartSeries]);

  const [dDate, setDDate] = useState(todayStr());
  const [dTunai, setDTunai] = useState('');
  const [dQris, setDQris] = useState('');
  const [dModal, setDModal] = useState('');
  const [dBensin, setDBensin] = useState('');
  const [dLain, setDLain] = useState('');
  const [dCatatanLain, setDCatatanLain] = useState('');

  const handleSaveDaily = async (e) => {
    e.preventDefault();
    const tunai = Number(dTunai) || 0;
    const qris = Number(dQris) || 0;
    const kotor = tunai + qris;
    const modal = Number(dModal) || 0;
    const bensin = Number(dBensin) || 0;
    const lain = Number(dLain) || 0;
    const bersih = kotor - modal - bensin - lain;

    await addDoc(collection(db, 'daily_reports'), {
      date: dDate,
      wartegUsername: currentUser.username,
      wartegName: currentUser.name,
      pendapatanTunai: tunai,
      pendapatanQris: qris,
      pendapatanKotor: kotor,
      modal,
      bensin,
      pengeluaranLain: lain,
      catatanLain: dCatatanLain.trim(),
      pendapatanBersih: bersih,
      createdAt: new Date().toISOString()
    });
    setDTunai(''); setDQris(''); setDModal(''); setDBensin(''); setDLain(''); setDCatatanLain('');
    alert('Laporan harian berhasil disimpan!');
  };

  const [opWarteg, setOpWarteg] = useState('');
  const [opDate, setOpDate] = useState(todayStr());
  const [opCategory, setOpCategory] = useState('Listrik');
  const [opAmount, setOpAmount] = useState('');
  const [opNote, setOpNote] = useState('');

  const handleSaveOp = async (e) => {
    e.preventDefault();
    const target = users.find((u) => u.username === opWarteg);
    if (!target) return alert('Pilih cabang warteg dulu');
    await addDoc(collection(db, 'operational_expenses'), {
      date: opDate,
      wartegUsername: target.username,
      wartegName: target.name,
      category: opCategory,
      amount: Number(opAmount) || 0,
      note: opNote.trim(),
      createdAt: new Date().toISOString()
    });
    setOpAmount(''); setOpNote('');
    alert('Biaya operasional berhasil dicatat!');
  };

  const [issueWarteg, setIssueWarteg] = useState('');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [issuePhoto, setIssuePhoto] = useState('');

  const [confirmingIssueId, setConfirmingIssueId] = useState(null);
  const [confirmRepairCost, setConfirmRepairCost] = useState('');
  const [confirmNote, setConfirmNote] = useState('');

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const compressed = await compressImage(file);
      setIssuePhoto(compressed);
    }
  };

  const handleSaveIssue = async (e) => {
    e.preventDefault();
    const targetUname = currentUser.role === 'warteg' ? currentUser.username : issueWarteg;
    const target = users.find((u) => u.username === targetUname);
    if (!target) return alert('Pilih cabang warteg dulu');

    await addDoc(collection(db, 'issues'), {
      wartegUsername: target.username,
      wartegName: target.name,
      title: issueTitle,
      description: issueDesc,
      photoBase64: issuePhoto,
      reportedBy: currentUser.name,
      status: 'pending',
      repairCost: 0,
      resolutionNote: '',
      confirmedBy: '',
      confirmedAt: '',
      createdAt: new Date().toISOString()
    });
    setIssueTitle(''); setIssueDesc(''); setIssuePhoto('');
    alert('Laporan masalah berhasil dikirim!');
  };

  const handleOpenConfirmIssue = (issue) => {
    setConfirmingIssueId(issue.id);
    setConfirmRepairCost(issue.repairCost ? String(issue.repairCost) : '');
    setConfirmNote(issue.resolutionNote || '');
  };

  const syncIssueCostToUnexpectedExpense = async (issue, cost, note, confirmedAtIso) => {
    const existingSnap = await getDocs(
      query(collection(db, 'operational_expenses'), where('sourceIssueId', '==', issue.id))
    );
    const expenseDate = toIsoDateLocal(parseDateOnly(confirmedAtIso) || new Date());
    const composedNote = note.trim()
      ? `Masalah "${issue.title}" - ${note.trim()}`
      : `Biaya masalah: ${issue.title}`;

    if (cost > 0) {
      const payload = {
        date: expenseDate,
        wartegUsername: issue.wartegUsername,
        wartegName: issue.wartegName,
        category: 'Biaya Tak Terduga',
        amount: cost,
        note: composedNote,
        sourceIssueId: issue.id,
        updatedAt: new Date().toISOString()
      };

      if (!existingSnap.empty) {
        await updateDoc(doc(db, 'operational_expenses', existingSnap.docs[0].id), payload);
      } else {
        await addDoc(collection(db, 'operational_expenses'), {
          ...payload,
          createdAt: new Date().toISOString()
        });
      }
    } else if (!existingSnap.empty) {
      for (const d of existingSnap.docs) {
        await deleteDoc(doc(db, 'operational_expenses', d.id));
      }
    }
  };

  const handleSubmitConfirmIssue = async (e, issue) => {
    e.preventDefault();
    const cost = Math.max(0, Number(confirmRepairCost) || 0);
    const confirmedAtIso = issue.confirmedAt || new Date().toISOString();

    await updateDoc(doc(db, 'issues', issue.id), {
      status: 'confirmed',
      repairCost: cost,
      resolutionNote: confirmNote.trim(),
      confirmedBy: `${currentUser.name} (${currentUser.role.toUpperCase()})`,
      confirmedAt: confirmedAtIso
    });

    await syncIssueCostToUnexpectedExpense(issue, cost, confirmNote, confirmedAtIso);

    setConfirmingIssueId(null);
    setConfirmRepairCost('');
    setConfirmNote('');
    alert(
      cost > 0
        ? 'Laporan masalah dikonfirmasi dan biaya masuk ke Biaya Operasional (Biaya Tak Terduga)!'
        : 'Laporan masalah berhasil dikonfirmasi!'
    );
  };

  const [newRole, setNewRole] = useState('warteg');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRekanList, setNewRekanList] = useState([]);

  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRekanList, setEditRekanList] = useState([]);

  const toggleRekanSelection = (currentList, setListFn, rekanUname) => {
    if (currentList.includes(rekanUname)) {
      setListFn(currentList.filter((item) => item !== rekanUname));
    } else {
      setListFn([...currentList, rekanUname]);
    }
  };

  const handleStartEdit = (user) => {
    setEditingUser(user);
    setEditName(user.name || '');
    setEditPassword(user.password || '');
    setEditPhone(user.phone || '');
    setEditRekanList(user.role === 'warteg' ? getWartegRekanList(user) : []);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editName.trim() || !editPassword.trim()) {
      return alert('Nama dan password tidak boleh kosong.');
    }

    const payload = {
      name: editName.trim(),
      password: editPassword.trim(),
      phone: editPhone.trim(),
      ...(editingUser.role === 'warteg'
        ? { rekanUsernames: editRekanList, rekanUsername: editRekanList[0] || '' }
        : {})
    };

    await updateDoc(doc(db, 'users', editingUser.username), payload);

    if (currentUser?.username === editingUser.username) {
      const updatedSession = { ...currentUser, ...payload };
      setCurrentUser(updatedSession);
      localStorage.setItem('wartegkita_user', JSON.stringify(updatedSession));
    }

    const targetUsername = editingUser.username;
    setEditingUser(null);
    alert(`Perubahan akun ${targetUsername} berhasil disimpan!`);
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    const uname = newUsername.trim().toLowerCase().replace(/\s+/g, '');
    if (!uname || !newPassword || !newName) return alert('Lengkapi username, password, dan nama!');
    await setDoc(doc(db, 'users', uname), {
      username: uname,
      password: newPassword,
      role: newRole,
      name: newName,
      phone: newPhone,
      ...(newRole === 'warteg'
        ? { rekanUsernames: newRekanList, rekanUsername: newRekanList[0] || '' }
        : {})
    });
    setNewUsername(''); setNewPassword(''); setNewName(''); setNewPhone(''); setNewRekanList([]);
    alert(`Akun ${uname} berhasil dibuat!`);
  };

  const handleDeleteUser = async (uname) => {
    if (uname === 'adminpusat') return;
    if (window.confirm(`Hapus akun "${uname}"?`)) {
      if (editingUser?.username === uname) setEditingUser(null);
      await deleteDoc(doc(db, 'users', uname));
    }
  };

  if (!currentUser) {
    return (
      <div
        style={{ backgroundImage: `url(${LOGIN_BG_URL})` }}
        className="relative min-h-screen bg-cover bg-center bg-no-repeat flex items-center justify-center p-4"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/60 via-slate-950/45 to-emerald-900/60 backdrop-blur-[1.5px]" />

        <div className="relative z-10 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl w-full max-w-md p-8 border border-white/60">
          <div className="flex flex-col items-center mb-6">
            <div className="w-14 h-14 bg-emerald-600 text-white rounded-2xl flex items-center justify-center mb-3 shadow-md">
              <Store size={30} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">WartegKita</h1>
            <p className="text-sm text-slate-600 text-center">Pembukuan Digital Transparan Multi-Cabang</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Masukkan username"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                required
              />
            </div>
            {loginError && <p className="text-sm text-red-600 font-medium">{loginError}</p>}
            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition shadow-sm"
            >
              Masuk
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems = [
    ...(currentUser.role !== 'warteg'
      ? [{ id: 'dashboard', label: 'Ringkasan', icon: TrendingUp }]
      : []),
    ...(currentUser.role === 'warteg'
      ? [{ id: 'input_harian', label: 'Input Harian', icon: Wallet }]
      : []),
    { id: 'laporan_harian', label: 'Laporan Harian', icon: FileText },
    { id: 'biaya_op', label: 'Biaya Operasional', icon: Receipt },
    { id: 'masalah', label: 'Laporan Masalah', icon: AlertTriangle },
    ...(currentUser.role === 'admin'
      ? [{ id: 'akun', label: 'Kelola Akun', icon: Users }]
      : []),
  ];

  const canConfirmIssue = currentUser.role === 'admin' || currentUser.role === 'rekan';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-emerald-700 text-white px-4 py-3 shadow-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Store size={24} />
            <div>
              <h1 className="font-bold text-lg leading-tight">WartegKita</h1>
              <p className="text-xs text-emerald-100">
                {currentUser.name} ({currentUser.role.toUpperCase()})
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 px-3 py-1.5 rounded-lg text-sm transition"
          >
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </header>

      <nav className="bg-white border-b border-slate-200 overflow-x-auto">
        <div className="max-w-6xl mx-auto flex px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon size={16} /> {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="max-w-6xl w-full mx-auto p-4 flex-1 space-y-6">
        {activeTab === 'dashboard' && currentUser.role !== 'warteg' && (
          <div className="space-y-5">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="relative">
                <Search size={18} className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari cepat: misal 'keuangan 2026-12-30', 'bulan desember', atau 'laporan masalah bulan desember'..."
                  className="w-full pl-10 pr-9 py-2.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl text-sm outline-none transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2"
                    title="Hapus pencarian"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {searchResult && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        Jawaban Instan Pencarian • {summaryWartegLabel}
                      </p>
                      <p className="text-sm font-bold text-slate-800">
                        Hasil untuk &ldquo;{searchQuery}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {searchResult.hasFinanceData && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('laporan_harian')}
                          className="px-3 py-1 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition"
                        >
                          Buka Laporan Harian
                        </button>
                      )}
                      {searchResult.matchedIssues.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('masalah')}
                          className="px-3 py-1 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-semibold transition"
                        >
                          Buka Laporan Masalah ({searchResult.matchedIssues.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {!searchResult.hasFinanceData && searchResult.matchedIssues.length === 0 ? (
                    <p className="text-sm text-slate-600 bg-white p-3 rounded-lg border border-emerald-100">
                      Tidak ditemukan data keuangan maupun laporan masalah yang cocok dengan kata kunci tersebut.
                    </p>
                  ) : (
                    <>
                      {searchResult.hasFinanceData && (
                        <div className="bg-white rounded-xl border border-emerald-200 p-3.5 space-y-2.5">
                          <p className="text-xs font-bold text-slate-700">
                            Ringkasan Keuangan Cocok ({searchResult.matchedDaily.length} laporan harian, {searchResult.matchedOp.length} biaya operasional)
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className="p-2.5 bg-slate-50 rounded-lg">
                              <span className="text-slate-500 block">Pendapatan Kotor</span>
                              <strong className="text-sm text-emerald-700">
                                {formatRp(searchResult.finance.totalKotor)}
                              </strong>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-lg">
                              <span className="text-slate-500 block">Tunai / QRIS</span>
                              <strong className="text-slate-800 block">
                                {formatRp(searchResult.finance.totalTunai)}
                              </strong>
                              <span className="text-sky-700 font-semibold">
                                QRIS: {formatRp(searchResult.finance.totalQris)}
                              </span>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-lg">
                              <span className="text-slate-500 block">Total Pengeluaran</span>
                              <strong className="text-sm text-rose-600">
                                {formatRp(searchResult.finance.totalPengeluaran)}
                              </strong>
                            </div>
                            <div className="p-2.5 bg-emerald-600 text-white rounded-lg">
                              <span className="text-emerald-100 block">Estimasi Bersih</span>
                              <strong className="text-sm">
                                {formatRp(searchResult.finance.totalBersih)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}

                      {searchResult.matchedIssues.length > 0 && (
                        <div className="bg-white rounded-xl border border-amber-200 p-3.5 space-y-2">
                          <p className="text-xs font-bold text-slate-700">
                            Laporan Masalah Cocok ({searchResult.matchedIssues.length})
                          </p>
                          <div className="divide-y divide-slate-100">
                            {searchResult.matchedIssues.map((iss) => {
                              const dt = parseDateOnly(iss.createdAt);
                              const tglLabel = dt ? toIsoDateLocal(dt) : '-';
                              return (
                                <div key={iss.id} className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-2 text-xs">
                                  <div>
                                    <p className="font-bold text-slate-800">
                                      {iss.title}{' '}
                                      <span className="font-normal text-slate-500">
                                        ({iss.wartegName} • {tglLabel})
                                      </span>
                                    </p>
                                    {iss.description && (
                                      <p className="text-slate-600 mt-0.5">{iss.description}</p>
                                    )}
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                                      iss.status === 'confirmed'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {iss.status === 'confirmed'
                                      ? `Terkonfirmasi (${formatRp(iss.repairCost || 0)})`
                                      : 'Menunggu Konfirmasi'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-800">Ringkasan Keuangan</h2>
                <div className="flex bg-slate-100 rounded-lg p-1 text-sm">
                  {[
                    { id: 'minggu', label: 'Mingguan' },
                    { id: 'bulan', label: 'Bulanan' },
                    { id: 'tahun', label: 'Tahunan' }
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeriodMode(p.id)}
                      className={`px-3 py-1 rounded-md font-medium transition ${
                        periodMode === p.id ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3 pt-1 border-t border-slate-100">
                {showSummaryWartegFilter && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Filter Cabang Warteg</label>
                    <select
                      value={summaryWartegFilter}
                      onChange={(e) => setSummaryWartegFilter(e.target.value)}
                      className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm bg-white"
                    >
                      <option value="ALL">Semua Cabang ({allowedWartegs.length})</option>
                      {allowedWartegs.map((w) => (
                        <option key={w.username} value={w.username}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {periodMode === 'minggu' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Mulai</label>
                      <input
                        type="date"
                        value={weekStart}
                        onChange={(e) => setWeekStart(e.target.value)}
                        className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Akhir</label>
                      <input
                        type="date"
                        value={weekEnd}
                        onChange={(e) => setWeekEnd(e.target.value)}
                        className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWeekStart(daysAgoStr(6));
                        setWeekEnd(todayStr());
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl"
                    >
                      7 Hari Terakhir
                    </button>
                  </>
                )}

                {periodMode === 'bulan' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Pilih Bulan</label>
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                        className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm"
                      >
                        {MONTHS.map((m) => (
                          <option key={m.value} value={m.value}>{m.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Pilih Tahun</label>
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm"
                      >
                        {availableYears.map((yr) => (
                          <option key={yr} value={yr}>{yr}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {periodMode === 'tahun' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Pilih Tahun</label>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm"
                    >
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500">Pendapatan Kotor (Tunai + QRIS)</p>
                <p className="text-xl font-bold text-emerald-700 mt-1">{formatRp(summaryByPeriod.totalKotor)}</p>
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-600">
                    Tunai: <strong className="text-slate-800">{formatRp(summaryByPeriod.totalTunai)}</strong>
                  </span>
                  <span className="text-sky-700">
                    QRIS: <strong>{formatRp(summaryByPeriod.totalQris)}</strong>
                  </span>
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500">Total Modal + Bensin + Lainnya</p>
                <p className="text-xl font-bold text-amber-600 mt-1">
                  {formatRp(summaryByPeriod.totalModal + summaryByPeriod.totalBensin + summaryByPeriod.totalLain)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500">Biaya Operasional (Listrik/Sewa/Tak Terduga)</p>
                <p className="text-xl font-bold text-rose-600 mt-1">{formatRp(summaryByPeriod.totalOp)}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm sm:col-span-2 lg:col-span-3">
                <p className="text-xs text-slate-500">Biaya Perbaikan Masalah (Terkonfirmasi — sudah masuk Biaya Tak Terduga)</p>
                <p className="text-xl font-bold text-orange-600 mt-1">{formatRp(summaryByPeriod.totalPerbaikan)}</p>
              </div>
              <div className="bg-emerald-600 text-white p-4 rounded-xl shadow-sm sm:col-span-2 lg:col-span-3">
                <p className="text-xs text-emerald-100">
                  Estimasi Pendapatan Bersih — {periodLabelText} • {summaryWartegLabel}
                </p>
                <p className="text-2xl font-bold mt-1">{formatRp(summaryByPeriod.totalBersih)}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <BarChart3 size={18} className="text-emerald-600" /> Grafik Perbandingan Kotor (Tunai & QRIS) vs Pengeluaran
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Menampilkan data {summaryWartegLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {chartGranularity === 'bulan' && (
                    <select
                      value={chartYear}
                      onChange={(e) => setChartYear(Number(e.target.value))}
                      className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs font-medium"
                    >
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>Tahun {yr}</option>
                      ))}
                    </select>
                  )}

                  <div className="flex bg-slate-100 rounded-lg p-1 text-xs">
                    {[
                      { id: 'hari', label: 'Hari' },
                      { id: 'minggu', label: 'Minggu' },
                      { id: 'bulan', label: 'Bulan' },
                      { id: 'tahun', label: 'Tahun' }
                    ].map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setChartGranularity(g.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${
                          chartGranularity === g.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 hover:bg-slate-200/70'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" /> Tunai
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-sky-500 inline-block" /> QRIS
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" /> Total Pengeluaran (Modal+Bensin+Lain+Operasional)
                </span>
              </div>

              {chartSeries.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Belum ada data transaksi untuk ditampilkan pada grafik.
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div className="min-w-[560px] h-64 flex items-end gap-3 pt-6 px-2 border-b border-slate-200">
                    {chartSeries.map((item) => {
                      const tunaiPct = Math.max(
                        item.tunai > 0 ? 4 : 0,
                        Math.round((item.tunai / chartMaxValue) * 100)
                      );
                      const qrisPct = Math.max(
                        item.qris > 0 ? 4 : 0,
                        Math.round((item.qris / chartMaxValue) * 100)
                      );
                      const expPct = Math.max(
                        item.pengeluaran > 0 ? 4 : 0,
                        Math.round((item.pengeluaran / chartMaxValue) * 100)
                      );

                      return (
                        <div
                          key={item.key}
                          className="flex-1 h-full flex flex-col items-center justify-end group"
                          title={`${item.subLabel || item.label}\nKotor: ${formatRp(item.kotor)} (Tunai: ${formatRp(item.tunai)} | QRIS: ${formatRp(item.qris)})\nPengeluaran: ${formatRp(item.pengeluaran)}\nBersih: ${formatRp(item.bersih)}`}
                        >
                          <div className="text-[10px] font-semibold text-slate-600 mb-1 whitespace-nowrap">
                            {formatShortRp(item.kotor)}
                          </div>
                          <div className="w-full max-w-[54px] h-44 flex items-end justify-center gap-0.5">
                            <div
                              style={{ height: `${tunaiPct}%` }}
                              className="w-1/3 bg-emerald-600 hover:bg-emerald-700 rounded-t-sm transition-all"
                            />
                            <div
                              style={{ height: `${qrisPct}%` }}
                              className="w-1/3 bg-sky-500 hover:bg-sky-600 rounded-t-sm transition-all"
                            />
                            <div
                              style={{ height: `${expPct}%` }}
                              className="w-1/3 bg-rose-500 hover:bg-rose-600 rounded-t-sm transition-all"
                            />
                          </div>
                          <div className="mt-2 text-[11px] font-medium text-slate-700 whitespace-nowrap">
                            {item.label}
                          </div>
                          <div
                            className={`text-[10px] font-semibold whitespace-nowrap ${
                              item.bersih >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {formatShortRp(item.bersih)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'input_harian' && currentUser.role === 'warteg' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-xl">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Calendar size={20} className="text-emerald-600" /> Input Laporan Harian
            </h2>
            <form onSubmit={handleSaveDaily} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={dDate}
                  onChange={(e) => setDDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pendapatan Tunai (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={dTunai}
                    onChange={(e) => setDTunai(e.target.value)}
                    placeholder="Contoh: 1800000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pendapatan QRIS (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={dQris}
                    onChange={(e) => setDQris(e.target.value)}
                    placeholder="Contoh: 700000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    required
                  />
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm flex justify-between items-center">
                <span className="text-slate-600 font-medium">Total Pendapatan Kotor (Tunai + QRIS):</span>
                <span className="font-bold text-emerald-700">
                  {formatRp((Number(dTunai) || 0) + (Number(dQris) || 0))}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Modal Hari Ini (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={dModal}
                    onChange={(e) => setDModal(e.target.value)}
                    placeholder="Contoh: 1200000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Uang Bensin (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={dBensin}
                    onChange={(e) => setDBensin(e.target.value)}
                    placeholder="Contoh: 50000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pengeluaran Lain-lain (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={dLain}
                    onChange={(e) => setDLain(e.target.value)}
                    placeholder="Contoh: 40000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Catatan Pengeluaran Lain-lain</label>
                <input
                  type="text"
                  value={dCatatanLain}
                  onChange={(e) => setDCatatanLain(e.target.value)}
                  placeholder="Contoh: Beli gas 3kg 2 tabung"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl text-sm flex justify-between items-center">
                <span className="text-emerald-800 font-medium">Estimasi Bersih Harian:</span>
                <span className="font-bold text-emerald-700">
                  {formatRp(
                    (Number(dTunai) || 0) +
                      (Number(dQris) || 0) -
                      (Number(dModal) || 0) -
                      (Number(dBensin) || 0) -
                      (Number(dLain) || 0)
                  )}
                </span>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} /> Simpan Laporan Harian
              </button>
            </form>
          </div>
        )}

        {activeTab === 'laporan_harian' && (
          <div className="space-y-4">
            {currentUser.role === 'admin' && editingDaily && (
              <div className="bg-emerald-50/80 p-5 rounded-2xl border border-emerald-200 shadow-sm max-w-2xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-slate-800">
                    Edit Laporan Harian — <span className="text-emerald-700">{editingDaily.wartegName}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingDaily(null)}
                    className="text-slate-500 hover:text-slate-700 p-1"
                    title="Tutup form edit"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleUpdateDaily} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                      <input
                        type="date"
                        value={editDDate}
                        onChange={(e) => setEditDDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Pendapatan Tunai (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={editDTunai}
                        onChange={(e) => setEditDTunai(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Pendapatan QRIS (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={editDQris}
                        onChange={(e) => setEditDQris(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Modal (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={editDModal}
                        onChange={(e) => setEditDModal(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Bensin (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={editDBensin}
                        onChange={(e) => setEditDBensin(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Lain-lain (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={editDLain}
                        onChange={(e) => setEditDLain(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
                      <input
                        type="text"
                        value={editDCatatanLain}
                        onChange={(e) => setEditDCatatanLain(e.target.value)}
                        placeholder="Catatan pengeluaran lain-lain"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-emerald-200 text-xs flex flex-wrap justify-between items-center gap-2">
                    <span className="text-slate-600 font-medium">
                      Kotor Baru: <strong className="text-emerald-700">{formatRp((Number(editDTunai) || 0) + (Number(editDQris) || 0))}</strong>
                    </span>
                    <span className="text-slate-600 font-medium">
                      Bersih Baru:{' '}
                      <strong className="text-emerald-700 text-sm">
                        {formatRp(
                          (Number(editDTunai) || 0) +
                            (Number(editDQris) || 0) -
                            (Number(editDModal) || 0) -
                            (Number(editDBensin) || 0) -
                            (Number(editDLain) || 0)
                        )}
                      </strong>
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm"
                    >
                      Simpan Perubahan Laporan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDaily(null)}
                      className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium rounded-xl text-sm"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-800">Riwayat Laporan Harian</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {currentUser.role === 'admin' && (
                    <>
                      <select
                        value={dailyWartegFilter}
                        onChange={(e) => setDailyWartegFilter(e.target.value)}
                        aria-label="Filter Nama Warteg"
                        className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                      >
                        <option value="ALL">Semua Nama Warteg</option>
                        {allowedWartegs.map((w) => (
                          <option key={w.username} value={w.username}>{w.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleExportDailyExcel}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition shadow-sm"
                      >
                        <Download size={16} /> Export ke Excel
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b">
                    <tr>
                      <th className="p-3">Tanggal</th>
                      <th className="p-3">Warteg</th>
                      <th className="p-3">Tunai</th>
                      <th className="p-3">QRIS</th>
                      <th className="p-3">Kotor</th>
                      <th className="p-3">Modal</th>
                      <th className="p-3">Bensin</th>
                      <th className="p-3">Lain-lain</th>
                      <th className="p-3">Catatan</th>
                      <th className="p-3">Bersih</th>
                      {currentUser.role === 'admin' && <th className="p-3">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDaily.map((r) => {
                      const { tunai, qris, totalKotor } = getReportTunaiQris(r);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="p-3 whitespace-nowrap">{r.date}</td>
                          <td className="p-3 font-medium">{r.wartegName}</td>
                          <td className="p-3 whitespace-nowrap">{formatRp(tunai)}</td>
                          <td className="p-3 text-sky-700 whitespace-nowrap">{formatRp(qris)}</td>
                          <td className="p-3 text-emerald-700 font-semibold whitespace-nowrap">{formatRp(totalKotor)}</td>
                          <td className="p-3 whitespace-nowrap">{formatRp(r.modal)}</td>
                          <td className="p-3 whitespace-nowrap">{formatRp(r.bensin)}</td>
                          <td className="p-3 text-amber-600 whitespace-nowrap">{formatRp(r.pengeluaranLain)}</td>
                          <td className="p-3 text-slate-500 text-xs">{r.catatanLain || '-'}</td>
                          <td className="p-3 font-bold text-emerald-700 whitespace-nowrap">{formatRp(r.pendapatanBersih)}</td>
                          {currentUser.role === 'admin' && (
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => handleStartEditDaily(r)}
                                className="text-emerald-600 hover:text-emerald-800 p-1"
                                title="Edit laporan harian"
                              >
                                <Pencil size={16} />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {filteredDaily.length === 0 && (
                      <tr>
                        <td colSpan={currentUser.role === 'admin' ? 11 : 10} className="p-6 text-center text-slate-400">
                          Belum ada laporan harian.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'biaya_op' && (
          <div className="space-y-6">
            {currentUser.role === 'admin' && editingOp && (
              <div className="bg-emerald-50/80 p-5 rounded-2xl border border-emerald-200 shadow-sm max-w-xl">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold text-slate-800">Edit Biaya Operasional (Admin)</h2>
                  <button
                    type="button"
                    onClick={() => setEditingOp(null)}
                    className="text-slate-500 hover:text-slate-700 p-1"
                    title="Tutup form edit"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleUpdateOp} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={editOpWarteg}
                      onChange={(e) => setEditOpWarteg(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                      required
                    >
                      <option value="">Pilih Cabang Warteg</option>
                      {allowedWartegs.map((w) => (
                        <option key={w.username} value={w.username}>{w.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={editOpDate}
                      onChange={(e) => setEditOpDate(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={editOpCategory}
                      onChange={(e) => setEditOpCategory(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                    >
                      <option>Listrik</option>
                      <option>Sewa Tempat</option>
                      <option>Biaya Tak Terduga</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      value={editOpAmount}
                      onChange={(e) => setEditOpAmount(e.target.value)}
                      placeholder="Nominal (Rp)"
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <input
                    type="text"
                    value={editOpNote}
                    onChange={(e) => setEditOpNote(e.target.value)}
                    placeholder="Keterangan singkat..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm"
                    >
                      Simpan Perubahan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingOp(null)}
                      className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium rounded-xl text-sm"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            )}

            {currentUser.role === 'admin' && !editingOp && (
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm max-w-xl">
                <h2 className="text-base font-bold text-slate-800 mb-3">Input Biaya Operasional (Admin)</h2>
                <form onSubmit={handleSaveOp} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={opWarteg}
                      onChange={(e) => setOpWarteg(e.target.value)}
                      className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                      required
                    >
                      <option value="">Pilih Cabang Warteg</option>
                      {allowedWartegs.map((w) => (
                        <option key={w.username} value={w.username}>{w.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={opDate}
                      onChange={(e) => setOpDate(e.target.value)}
                      className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={opCategory}
                      onChange={(e) => setOpCategory(e.target.value)}
                      className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    >
                      <option>Listrik</option>
                      <option>Sewa Tempat</option>
                      <option>Biaya Tak Terduga</option>
                    </select>
                    <input
                      type="number"
                      value={opAmount}
                      onChange={(e) => setOpAmount(e.target.value)}
                      placeholder="Nominal (Rp)"
                      className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <input
                    type="text"
                    value={opNote}
                    onChange={(e) => setOpNote(e.target.value)}
                    placeholder="Keterangan singkat..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                  <button type="submit" className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-sm">
                    Simpan Biaya Operasional
                  </button>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <h2 className="text-lg font-bold text-slate-800">Daftar Biaya Operasional</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b">
                    <tr>
                      <th className="p-3">Tanggal</th>
                      <th className="p-3">Warteg</th>
                      <th className="p-3">Kategori</th>
                      <th className="p-3">Nominal</th>
                      <th className="p-3">Keterangan</th>
                      {currentUser.role === 'admin' && <th className="p-3">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOp.map((e) => (
                      <tr key={e.id}>
                        <td className="p-3 whitespace-nowrap">{e.date}</td>
                        <td className="p-3 font-medium">{e.wartegName}</td>
                        <td className="p-3">{e.category}</td>
                        <td className="p-3 font-bold text-rose-600 whitespace-nowrap">{formatRp(e.amount)}</td>
                        <td className="p-3 text-slate-500">{e.note || '-'}</td>
                        {currentUser.role === 'admin' && (
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => handleStartEditOp(e)}
                              className="text-emerald-600 hover:text-emerald-800 p-1"
                              title="Edit biaya operasional"
                            >
                              <Pencil size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'masalah' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm max-w-xl">
              <h2 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Camera size={18} className="text-amber-600" /> Laporkan Kerusakan / Masalah
              </h2>
              <form onSubmit={handleSaveIssue} className="space-y-3">
                {currentUser.role !== 'warteg' && (
                  <select
                    value={issueWarteg}
                    onChange={(e) => setIssueWarteg(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    required
                  >
                    <option value="">Pilih Cabang Warteg</option>
                    {allowedWartegs.map((w) => (
                      <option key={w.username} value={w.username}>{w.name}</option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="Judul masalah (misal: Kompor gas bocor)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  required
                />
                <textarea
                  value={issueDesc}
                  onChange={(e) => setIssueDesc(e.target.value)}
                  placeholder="Detail kerusakan..."
                  rows="2"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="text-sm text-slate-600"
                />
                {issuePhoto && <img src={issuePhoto} alt="Preview" className="w-40 h-28 object-cover rounded-lg border" />}
                <button type="submit" className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-sm">
                  Kirim Laporan Masalah
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredIssues.map((i) => {
                const isConfirmed = i.status === 'confirmed';
                const isEditingConfirm = confirmingIssueId === i.id;
                return (
                  <div key={i.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold text-slate-800">{i.title}</p>
                        <p className="text-xs text-slate-500">{i.wartegName} • oleh {i.reportedBy}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                          isConfirmed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isConfirmed ? 'Terkonfirmasi' : 'Menunggu Konfirmasi'}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600">{i.description || '-'}</p>

                    {i.photoBase64 && (
                      <img src={i.photoBase64} alt={i.title} className="w-full h-48 object-cover rounded-xl border" />
                    )}

                    {isConfirmed && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                        <p className="font-semibold text-slate-700">
                          Biaya Perbaikan: <span className="text-orange-600">{formatRp(i.repairCost || 0)}</span>
                        </p>
                        {Number(i.repairCost || 0) > 0 && (
                          <p className="text-emerald-700 font-medium">
                            Tercatat otomatis di Biaya Operasional (Biaya Tak Terduga)
                          </p>
                        )}
                        {i.resolutionNote && (
                          <p className="text-slate-600">Catatan: {i.resolutionNote}</p>
                        )}
                        {i.confirmedBy && (
                          <p className="text-slate-400">Dikonfirmasi oleh {i.confirmedBy}</p>
                        )}
                      </div>
                    )}

                    {canConfirmIssue && !isEditingConfirm && (
                      <button
                        type="button"
                        onClick={() => handleOpenConfirmIssue(i)}
                        className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition"
                      >
                        {isConfirmed ? 'Ubah Konfirmasi / Biaya Perbaikan' : 'Konfirmasi Masalah & Biaya Perbaikan'}
                      </button>
                    )}

                    {canConfirmIssue && isEditingConfirm && (
                      <form
                        onSubmit={(e) => handleSubmitConfirmIssue(e, i)}
                        className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2.5"
                      >
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Biaya Perbaikan (Rp) — jika lebih dari 0 akan masuk ke Biaya Tak Terduga
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={confirmRepairCost}
                            onChange={(e) => setConfirmRepairCost(e.target.value)}
                            placeholder="Contoh: 150000"
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Catatan Penanganan / Perbaikan
                          </label>
                          <input
                            type="text"
                            value={confirmNote}
                            onChange={(e) => setConfirmNote(e.target.value)}
                            placeholder="Contoh: Ganti selang regulator gas"
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                          >
                            Simpan Konfirmasi
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingIssueId(null)}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-medium rounded-lg"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'akun' && currentUser.role === 'admin' && (
          <div className="space-y-6">
            {editingUser && (
              <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 shadow-sm max-w-xl">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold text-slate-800">
                    Edit Akun: <span className="font-mono text-emerald-700">{editingUser.username}</span> ({editingUser.role.toUpperCase()})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="text-slate-500 hover:text-slate-700 p-1"
                    title="Tutup edit"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleUpdateUser} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Nama</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Password Baru</label>
                      <input
                        type="text"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="Masukkan password baru"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Telepon</label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Nomor Telepon"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm"
                    />
                  </div>
                  {editingUser.role === 'warteg' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Rekan Bisnis Pemegang Cabang (Bisa pilih lebih dari satu)
                      </label>
                      <div className="bg-white border border-slate-300 rounded-xl p-2.5 max-h-40 overflow-y-auto space-y-1.5">
                        {rekanUsers.length === 0 && (
                          <p className="text-xs text-slate-400">Belum ada akun rekan bisnis.</p>
                        )}
                        {rekanUsers.map((r) => (
                          <label key={r.username} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editRekanList.includes(r.username)}
                              onChange={() => toggleRekanSelection(editRekanList, setEditRekanList, r.username)}
                              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <span>{r.name} <span className="text-xs text-slate-400">({r.username})</span></span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm"
                    >
                      Simpan Perubahan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium rounded-xl text-sm"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm max-w-xl">
              <h2 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Plus size={18} className="text-emerald-600" /> Buat Akun Rekan / Warteg Baru
              </h2>
              <form onSubmit={handleAddUser} className="space-y-3">
                <select
                  value={newRole}
                  onChange={(e) => {
                    setNewRole(e.target.value);
                    setNewRekanList([]);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  <option value="warteg">Akun Warteg (Karyawan)</option>
                  <option value="rekan">Akun Rekan Bisnis</option>
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Username (tanpa spasi)"
                    className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    required
                  />
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Password"
                    className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    required
                  />
                </div>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={newRole === 'warteg' ? 'Nama Cabang Warteg' : 'Nama Lengkap Rekan'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  required
                />
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Nomor Telepon"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
                {newRole === 'warteg' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Rekan Bisnis Pemegang Cabang (Opsional, bisa pilih lebih dari satu)
                    </label>
                    <div className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 max-h-40 overflow-y-auto space-y-1.5">
                      {rekanUsers.length === 0 && (
                        <p className="text-xs text-slate-400">Belum ada akun rekan bisnis.</p>
                      )}
                      {rekanUsers.map((r) => (
                        <label key={r.username} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newRekanList.includes(r.username)}
                            onChange={() => toggleRekanSelection(newRekanList, setNewRekanList, r.username)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>{r.name} <span className="text-xs text-slate-400">({r.username})</span></span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm">
                  Buat Akun
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <h2 className="text-lg font-bold text-slate-800">Daftar Semua Akun</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b">
                    <tr>
                      <th className="p-3">Username</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Nama</th>
                      <th className="p-3">Telepon</th>
                      <th className="p-3">Rekan</th>
                      <th className="p-3">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => {
                      const rekanDisplay =
                        u.role === 'warteg'
                          ? getWartegRekanList(u)
                              .map((uname) => rekanNameMap[uname] || uname)
                              .join(', ') || '-'
                          : '-';
                      return (
                        <tr key={u.username}>
                          <td className="p-3 font-mono font-medium">{u.username}</td>
                          <td className="p-3 uppercase text-xs font-bold">{u.role}</td>
                          <td className="p-3">{u.name}</td>
                          <td className="p-3">{u.phone || '-'}</td>
                          <td className="p-3">{rekanDisplay}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(u)}
                                className="text-emerald-600 hover:text-emerald-800 p-1"
                                title="Edit akun / ganti password / atur rekan"
                              >
                                <Pencil size={16} />
                              </button>
                              {u.username !== 'adminpusat' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.username)}
                                  className="text-red-500 hover:text-red-700 p-1"
                                  title="Hapus akun"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
