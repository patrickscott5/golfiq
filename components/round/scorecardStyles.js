"use client";

export const SCORECARD_CSS = `
  @keyframes fadeUp   { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:none } }
  @keyframes slideIn  { from { opacity:0; transform:translateX(32px) } to { opacity:1; transform:none } }

  .sc-shell { width:100%; }

  .sc-course-header {
    padding: 1rem 0 1rem;
    border-bottom: 1px solid rgba(255,255,255,0.09);
    margin-bottom: 1.1rem;
  }
  .sc-course-name {
    font-family: var(--font-display);
    font-size: 1.2rem;
    font-weight: 400;
    color: var(--cream);
    margin-bottom: 0.2rem;
  }
  .sc-course-meta {
    display: flex;
    gap: 0.75rem;
    font-size: 0.72rem;
    color: var(--cream-dim);
    align-items: center;
    flex-wrap: wrap;
  }
  .sc-tee-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.68rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--gold);
    border: 1px solid rgba(196,160,80,0.35);
    border-radius: 4px;
    padding: 0.18rem 0.55rem;
  }
  .sc-tee-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    display: inline-block;
  }

  .sc-summary-strip {
    background: rgba(23,42,28,0.9);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 12px;
    padding: 0.85rem 1.1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.9rem;
  }
  .sc-stat { text-align: center; }
  .sc-stat-label {
    font-size: 0.57rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    margin-bottom: 0.15rem;
  }
  .sc-stat-val {
    font-family: var(--font-display);
    font-size: 1.25rem;
    color: var(--cream);
    font-variant-numeric: tabular-nums;
  }
  .sc-stat-val.plus  { color: #e07b5a; }
  .sc-stat-val.even  { color: var(--gold); }
  .sc-stat-val.under { color: #4caf7d; }

  .sc-pips {
    display: flex;
    gap: 3px;
    margin-bottom: 1rem;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }
  .sc-pips::-webkit-scrollbar { display: none; }
  .sc-pip {
    flex: 0 0 auto;
    width: 27px; height: 27px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.63rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    border: 1.5px solid transparent;
    cursor: pointer;
    transition: all 0.15s ease;
    background: rgba(255,255,255,0.03);
    border-color: rgba(255,255,255,0.09);
    color: rgba(240,232,216,0.35);
  }
  .sc-pip.active   { border-color: var(--gold); color: var(--gold); background: rgba(196,160,80,0.13); }
  .sc-pip.done-par { background: rgba(240,232,216,0.06); border-color: rgba(240,232,216,0.18); color: rgba(240,232,216,0.5); }
  .sc-pip.done-birdie { background: rgba(76,175,125,0.14); border-color: #4caf7d; color: #4caf7d; }
  .sc-pip.done-eagle  { background: rgba(245,200,66,0.14); border-color: #f5c842; color: #f5c842; }
  .sc-pip.done-bogey  { background: rgba(224,123,90,0.11); border-color: #e07b5a; color: #e07b5a; }
  .sc-pip.done-double { background: rgba(192,57,43,0.11); border-color: #c0392b; color: #c0392b; }

  .sc-hole-card {
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 16px;
    overflow: hidden;
    animation: fadeUp 0.28s ease forwards;
    margin-bottom: 1rem;
  }
  .sc-hole-header {
    background: rgba(23,42,28,0.9);
    border-bottom: 1px solid rgba(255,255,255,0.09);
    padding: 0.9rem 1.2rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .sc-hole-num { display: flex; flex-direction: column; }
  .sc-hole-num-label {
    font-size: 0.58rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    margin-bottom: 0.08rem;
  }
  .sc-hole-num-val {
    font-family: var(--font-display);
    font-size: 1.9rem;
    font-weight: 600;
    color: var(--gold);
    line-height: 1;
  }
  .sc-hole-stats { display: flex; gap: 1.4rem; }
  .sc-hole-stat { text-align: center; }
  .sc-hole-stat-label {
    font-size: 0.58rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    margin-bottom: 0.18rem;
  }
  .sc-hole-stat-val {
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 400;
    color: var(--cream);
    font-variant-numeric: tabular-nums;
  }
  .sc-hole-stat-val.par { color: var(--gold); }

  .sc-hole-body {
    padding: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }

  .sc-section-label {
    font-size: 0.95rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 0.85rem;
    text-align: center;
    display: block;
    width: 100%;
    border: 1px solid rgba(196,160,80,0.35);
    border-radius: 8px;
    padding: 0.32rem 0.7rem;
    background: rgba(196,160,80,0.13);
  }

  .sc-score-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.2rem;
  }
  .sc-score-btn {
    width: 44px; height: 44px;
    border-radius: 50%;
    border: 1.5px solid rgba(255,255,255,0.12);
    background: transparent;
    color: rgba(240,232,216,0.5);
    font-size: 1.3rem;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sc-score-btn:hover { border-color: var(--gold); color: var(--gold); }
  .sc-score-display {
    min-width: 70px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.22rem;
  }
  .sc-score-num {
    font-family: var(--font-display);
    font-size: 2.9rem;
    font-weight: 600;
    color: var(--cream);
    line-height: 1;
    font-variant-numeric: tabular-nums;
    transition: color 0.2s ease;
  }
  .sc-score-num.birdie { color: #4caf7d; }
  .sc-score-num.eagle  { color: #f5c842; }
  .sc-score-num.bogey  { color: #e07b5a; }
  .sc-score-num.double { color: #c0392b; }
  .sc-score-lbl {
    font-size: 0.7rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    min-height: 1em;
    transition: color 0.2s ease;
  }
  .sc-score-lbl.birdie { color: #4caf7d; }
  .sc-score-lbl.eagle  { color: #f5c842; }
  .sc-score-lbl.bogey  { color: #e07b5a; }
  .sc-score-lbl.double { color: #c0392b; }

  .sc-fw-compass {
    display: grid;
    grid-template-columns: 54px 96px 54px;
    grid-template-rows: 54px 46px 54px;
    gap: 5px;
    width: fit-content;
    margin: 0 auto;
    align-items: center;
    justify-items: center;
  }
  .sc-fw-arrow {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
    padding: 0;
    background: none;
    border: none;
    transition: all 0.15s ease;
  }
  .sc-fw-arrow svg { display: block; transition: all 0.15s ease; }
  .sc-fw-arrow .fw-lbl {
    font-size: 0.58rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    transition: color 0.15s ease;
    line-height: 1;
  }
  .sc-fw-arrow .fw-shape { fill: rgba(255,255,255,0.055); stroke: rgba(255,255,255,0.09); stroke-width: 1.5; transition: all 0.15s ease; }
  .sc-fw-arrow.active .fw-shape { fill: rgba(196,160,80,0.18); stroke: var(--gold); }
  .sc-fw-arrow.active .fw-lbl   { color: var(--gold); }
  .sc-fw-long  { grid-column: 2; grid-row: 1; }
  .sc-fw-left  { grid-column: 1; grid-row: 2; }
  .sc-fw-right { grid-column: 3; grid-row: 2; }
  .sc-fw-short { grid-column: 2; grid-row: 3; }

  .sc-fw-fairway-btn {
    grid-column: 2; grid-row: 2;
    width: 100%; height: 100%;
    border-radius: 10px;
    border: 1.5px solid rgba(255,255,255,0.09);
    background: rgba(255,255,255,0.02);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    cursor: pointer;
    transition: all 0.15s ease;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
  }
  .sc-fw-fairway-btn.fairway-hit {
    background: rgba(76,175,125,0.14);
    border-color: #4caf7d;
    color: #4caf7d;
  }

  .sc-putts-row {
    display: flex;
    gap: 0.5rem;
    justify-content: center;
    flex-wrap: wrap;
  }
  .sc-putt-btn {
    width: 48px; height: 48px;
    border-radius: 10px;
    border: 1.5px solid rgba(255,255,255,0.09);
    background: transparent;
    color: rgba(240,232,216,0.5);
    font-size: 1rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sc-putt-btn.active {
    background: rgba(196,160,80,0.13);
    border-color: var(--gold);
    color: var(--gold);
  }

  .sc-gir-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 10px;
    padding: 0.7rem 0.95rem;
  }
  .sc-gir-label { font-size: 0.72rem; color: rgba(240,232,216,0.5); }
  .sc-gir-badge {
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: 600;
    padding: 0.18rem 0.6rem;
    border-radius: 4px;
  }
  .sc-gir-yes { background: rgba(76,175,125,0.14); color: #4caf7d; border: 1px solid rgba(76,175,125,0.4); }
  .sc-gir-no  { background: rgba(255,255,255,0.04); color: rgba(240,232,216,0.4); border: 1px solid rgba(255,255,255,0.09); }

  .sc-hole-nav {
    display: flex;
    gap: 0.7rem;
    padding-top: 0.1rem;
  }
  .sc-nav-back {
    flex: 0 0 auto;
    padding: 0.85rem 1.1rem;
    border-radius: 10px;
    font-family: var(--font-body);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    background: transparent;
    border: 1px solid rgba(255,255,255,0.09);
    color: rgba(240,232,216,0.5);
    transition: all 0.18s ease;
  }
  .sc-nav-next {
    flex: 1;
    padding: 0.85rem;
    border-radius: 10px;
    font-family: var(--font-body);
    font-size: 0.875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
    border: none;
    transition: all 0.18s ease;
    background: linear-gradient(135deg, var(--gold-dim), var(--gold));
    color: var(--green-deep);
  }

  .sc-fairway-dimmed { opacity: 0.35; pointer-events: none; }
`;
