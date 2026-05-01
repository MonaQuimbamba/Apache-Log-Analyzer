import { useRef, useState } from 'react';
import styles from './DropZone.module.css';

export default function DropZone({ onFile }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  function readFile(file) {
    const reader = new FileReader();
    reader.onload = e => onFile(e.target.result, file.name);
    reader.readAsText(file);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <span className={styles.logo}>◆ APACHE LOG ANALYZER</span>
        <span className={styles.tagline}>DFIR · Attack Detection · URL Decoder</span>
      </div>

      <div
        className={`${styles.dropZone} ${dragging ? styles.dragging : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current.click()}
      >
        <div className={styles.icon}>📄</div>
        <div className={styles.title}>Drop your CSV log file here</div>
        <div className={styles.sub}>or click to browse</div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.log,.txt"
          style={{ display: 'none' }}
          onChange={e => { if (e.target.files[0]) readFile(e.target.files[0]); }}
        />
      </div>

      <div className={styles.features}>
        {[
          { icon: '🔍', text: 'SQL Injection detection' },
          { icon: '⚡', text: 'XSS pattern matching' },
          { icon: '📂', text: 'LFI / RFI detection' },
          { icon: '💀', text: 'RCE identification' },
          { icon: '🤖', text: 'Scanner fingerprinting' },
          { icon: '🔓', text: 'URL decode (multi-layer)' },
          { icon: '📊', text: 'Attack timeline view' },
          { icon: '🌐', text: 'Top attacker ranking' },
        ].map(f => (
          <div key={f.text} className={styles.featureCard}>
            <span className={styles.featureIcon}>{f.icon}</span>
            <span>{f.text}</span>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        Supports XAMPP / Apache combined log format exported to CSV via KAPE or similar forensic tools
      </div>
    </div>
  );
}
