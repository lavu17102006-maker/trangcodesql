import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AudioLines,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Code2,
  Database,
  Disc3,
  ListMusic,
  Play,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Terminal,
  WandSparkles,
  X,
} from 'lucide-react';
import './styles.css';

const starterQueries = [
  {
    label: 'Bài hát phổ biến',
    icon: AudioLines,
    sql: `SELECT b.ten AS bai_hat, n.ten AS nghe_si, b.luot_nghe
FROM trang.bai_hat b
JOIN trang.album a ON a.id = b.album_id
JOIN trang.nghe_si n ON n.id = a.nghe_si_id
ORDER BY b.luot_nghe DESC
LIMIT 5;`,
  },
  {
    label: 'Thống kê nghệ sĩ',
    icon: Disc3,
    sql: `SELECT n.ten AS nghe_si, COUNT(b.id) AS so_bai_hat,
       SUM(b.luot_nghe) AS tong_luot_nghe
FROM trang.nghe_si n
JOIN trang.album a ON a.nghe_si_id = n.id
JOIN trang.bai_hat b ON b.album_id = a.id
GROUP BY n.id, n.ten
ORDER BY tong_luot_nghe DESC;`,
  },
  {
    label: 'Danh sách playlist',
    icon: ListMusic,
    sql: `SELECT p.ten AS playlist, COUNT(pb.bai_hat_id) AS so_bai_hat
FROM trang.playlist p
LEFT JOIN trang.playlist_bai_hat pb ON pb.playlist_id = p.id
GROUP BY p.id, p.ten;`,
  },
];

const tableInfo = [
  { name: 'nghe_si', description: 'Thông tin nghệ sĩ', icon: Disc3 },
  { name: 'album', description: 'Album & thể loại', icon: Database },
  { name: 'bai_hat', description: 'Bài hát & lượt nghe', icon: AudioLines },
  { name: 'playlist', description: 'Bộ sưu tập', icon: ListMusic },
  { name: 'playlist_bai_hat', description: 'Bài hát trong playlist', icon: Table2 },
];

function App() {
  const [connected, setConnected] = useState(false);
  const [checkingConnection, setCheckingConnection] = useState(true);
  const [sql, setSql] = useState(starterQueries[0].sql);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [activeQuery, setActiveQuery] = useState(starterQueries[0].label);
  const [running, setRunning] = useState(false);
  const editorRef = useRef(null);

  async function checkConnection() {
    setCheckingConnection(true);
    try {
      const response = await fetch('/api/health');
      const status = await response.json();
      if (!response.ok) throw new Error(status.error || 'Không thể kết nối MySQL/MariaDB.');
      setConnected(true);
      setError('');
    } catch (connectionError) {
      setConnected(false);
      setError(`Không thể kết nối MySQL/MariaDB: ${connectionError.message}`);
    } finally {
      setCheckingConnection(false);
    }
  }

  useEffect(() => {
    checkConnection();
  }, []);

  async function runQuery() {
    if (!connected || running) return;
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql }),
      });
      const output = await response.json();
      if (!response.ok) throw new Error(output.error || 'Truy vấn thất bại.');
      setResult(output);
    } catch (queryError) {
      setError(queryError.message);
    } finally {
      setRunning(false);
    }
  }

  function chooseQuery(query) {
    setSql(query.sql);
    setActiveQuery(query.label);
    setError('');
  }

  function useTable(name) {
    setSql(`SELECT *\nFROM trang.${name}\nLIMIT 100;`);
    setActiveQuery('Truy vấn mới');
    setError('');
    editorRef.current?.focus();
  }

  function onEditorKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runQuery();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = event.currentTarget.selectionStart;
      const end = event.currentTarget.selectionEnd;
      const next = `${sql.slice(0, start)}  ${sql.slice(end)}`;
      setSql(next);
      requestAnimationFrame(() => {
        event.currentTarget.selectionStart = event.currentTarget.selectionEnd = start + 2;
      });
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Trang SQL Studio">
          <span className="brand-mark"><AudioLines size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">trang<span>.</span><small>SQL STUDIO</small></span>
        </a>
        <div className="workspace-label">KHÔNG GIAN LÀM VIỆC</div>
        <button className="workspace-switch">
          <span className="workspace-avatar">T</span>
          <span className="workspace-copy"><strong>Thư viện âm nhạc</strong><small>Cá nhân</small></span>
          <ChevronDown size={15} />
        </button>
        <div className="nav-caption">CƠ SỞ DỮ LIỆU</div>
        <button className="database-nav active"><Database size={16} /><span>trang</span><span className="live-dot" /></button>
        <div className="tables-heading"><span>BẢNG</span><span>5</span></div>
        <div className="table-list">
          {tableInfo.map(({ name, description, icon: Icon }) => (
            <button className="table-nav" key={name} onClick={() => useTable(name)} title={`Mở bảng ${name}`}>
              <Icon size={15} /><span className="table-nav-copy"><strong>{name}</strong><small>{description}</small></span>
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="storage-status"><span className="status-icon"><Check size={13} /></span><span><strong>{connected ? 'MySQL/MariaDB sẵn sàng' : 'Chưa kết nối'}</strong><small>{connected ? 'Đang kết nối tới database trang' : 'Kiểm tra cấu hình server'}</small></span></div>
          <button className="help-link"><CircleHelp size={15} /> Hướng dẫn SQL <span>↗</span></button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Cơ sở dữ liệu</span><span className="crumb-slash">/</span><strong>trang</strong><span className="crumb-slash">/</span><span>Trình truy vấn</span></div>
          <div className="topbar-actions"><span className="privacy-tag"><span /> DỮ LIỆU CÔ LẬP</span><button className="avatar" title="Tài khoản">L</button></div>
        </header>
        <div className="content-area">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-line" /> KHÔNG GIAN TRUY VẤN</div><h1>Trình truy vấn<span>.</span></h1><p>Khám phá thư viện âm nhạc bằng SQL.</p></div>
            <button className="reset-button" onClick={checkConnection} disabled={checkingConnection}><RotateCcw size={15} /> {checkingConnection ? 'Đang kiểm tra' : 'Kiểm tra kết nối'}</button>
          </div>
          <section className="query-section">
            <div className="section-topline"><div className="section-title"><Terminal size={16} /><h2>Trình soạn thảo</h2><span className="engine-chip">MySQL / MariaDB</span></div><span className="shortcut"><kbd>Ctrl</kbd><span>+</span><kbd>Enter</kbd><span>để chạy</span></span></div>
            <div className="editor-frame">
              <div className="editor-gutter" aria-hidden="true">{sql.split('\n').map((_, index) => <span key={index}>{String(index + 1).padStart(2, '0')}</span>)}</div>
              <textarea
                ref={editorRef}
                aria-label="Trình soạn thảo SQL"
                spellCheck="false"
                value={sql}
                onChange={(event) => { setSql(event.target.value); setActiveQuery('Truy vấn mới'); }}
                onKeyDown={onEditorKeyDown}
              />
              <div className="editor-language">SQL</div>
            </div>
            <div className="editor-toolbar"><div className="query-label"><span className="query-label-dot" />{activeQuery}</div><div className="editor-actions"><button className="icon-button" title="Xóa nội dung" onClick={() => { setSql(''); setActiveQuery('Truy vấn mới'); }}><X size={16} /></button><button className="new-query" onClick={() => { setSql(''); setActiveQuery('Truy vấn mới'); }}><Plus size={15} /> Truy vấn mới</button><button className="run-button" onClick={runQuery} disabled={!connected || running}><Play size={14} fill="currentColor" />{running ? 'Đang chạy' : connected ? 'Chạy truy vấn' : 'Chưa kết nối'}</button></div></div>
          </section>

          <section className="results-section">
            <div className="results-heading"><div className="results-title"><Table2 size={16} /><h2>Kết quả</h2>{result && <span className="row-count">{result.affected} dòng</span>}</div><div className="results-meta"><Clock3 size={13} /><span>{error ? 'Kết nối hoặc truy vấn thất bại' : result ? 'Hoàn tất' : 'Chưa có kết quả'}</span></div></div>
            <div className={`result-panel ${error ? 'has-error' : ''}`}>
              {error ? <div className="error-state"><span className="error-mark">!</span><div><strong>Không thể kết nối hoặc chạy truy vấn</strong><p>{error}</p></div></div> : result ? result.columns.length ? <div className="table-scroll"><table><thead><tr>{result.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{result.rows.length ? result.rows.map((row, rowIndex) => <tr key={rowIndex}>{result.columns.map((column) => <td key={column}>{row[column] === null ? <span className="null-value">NULL</span> : String(row[column])}</td>)}</tr>) : <tr><td className="empty-rows" colSpan={result.columns.length}>Truy vấn thành công, không có dòng dữ liệu.</td></tr>}</tbody></table></div> : <div className="success-state"><span className="success-mark"><Check size={15} /></span><div><strong>Truy vấn thực thi thành công</strong><p>Lệnh đã chạy nhưng không trả về bảng dữ liệu.</p></div></div> : <div className="empty-state"><span className="empty-icon"><Search size={18} /></span><strong>Kết quả sẽ xuất hiện ở đây</strong><p>Chạy một truy vấn hoặc chọn gợi ý bên dưới để bắt đầu.</p></div>}
            </div>
          </section>

          <section className="examples-section"><div className="examples-heading"><div><WandSparkles size={15} /><h2>Bắt đầu nhanh</h2></div><span>CHỌN ĐỂ DÙNG</span></div><div className="example-list">{starterQueries.map(({ label, icon: Icon, sql: sample }) => <button className={`example-item ${activeQuery === label ? 'selected' : ''}`} key={label} onClick={() => chooseQuery({ label, sql: sample })}><span className="example-icon"><Icon size={16} /></span><span className="example-copy"><strong>{label}</strong><small>{sample.split('\n')[0].replace(/\s+/g, ' ').slice(0, 54)}</small></span><Code2 className="example-arrow" size={15} /></button>)}</div></section>
          <footer className="page-footer"><span><span className="footer-pulse" /> MySQL / MariaDB trên server</span><span>SQL được thực thi trên cơ sở dữ liệu đã cấu hình</span></footer>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
