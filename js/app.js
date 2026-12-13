/**
 * 조윤설의 우리나라 토종 생물 소개 — 인터랙티브 도감 애플리케이션
 */

(function () {
  'use strict';

  const insects = window.INSECTS_DATA || [];
  const quizItems = window.QUIZ_DATA || [];

  const STORAGE_KEYS = {
    stamps: 'yunseol_biodiversity_stamps_v1',
    theme: 'yunseol_biodiversity_theme_v1'
  };

  // Application State
  const state = {
    selectedInsectId: null, // null = 전체 보기, string = 특정 곤충 상세 보기
    searchQuery: '',
    seasonFilter: 'all',
    habitatFilter: 'all',
    stampedIds: loadStampedIds(),
    quiz: {
      currentIndex: 0,
      score: 0,
      answered: false,
      selectedOption: null,
      finished: false
    }
  };

  // DOM References
  const els = {
    header: document.getElementById('siteHeader'),
    insectDropdown: document.getElementById('insectDropdown'),
    insectMenuBtn: document.getElementById('insectMenuBtn'),
    navInsectMenuGrid: document.getElementById('navInsectMenuGrid'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    mobileInsectMenu: document.getElementById('mobileInsectMenu'),
    heroQuickPills: document.getElementById('heroQuickPills'),
    catalogTabs: document.getElementById('catalogTabs'),
    searchInput: document.getElementById('searchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    seasonFilterChips: document.getElementById('seasonFilterChips'),
    habitatFilterChips: document.getElementById('habitatFilterChips'),
    resultCountText: document.getElementById('resultCountText'),
    specimenDetail: document.getElementById('specimenDetail'),
    specimenGrid: document.getElementById('specimenGrid'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    calendarMatrix: document.getElementById('calendarMatrix'),
    quizStepLabel: document.getElementById('quizStepLabel'),
    quizScoreLabel: document.getElementById('quizScoreLabel'),
    quizProgressFill: document.getElementById('quizProgressFill'),
    quizCard: document.getElementById('quizCard'),
    stampCountText: document.getElementById('stampCountText'),
    heroStampStat: document.getElementById('heroStampStat'),
    stampSummaryBtn: document.getElementById('stampSummaryBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    lightbox: document.getElementById('photoLightbox'),
    lightboxBackdrop: document.getElementById('lightboxBackdrop'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    toast: document.getElementById('toastMessage')
  };

  let toastTimer = null;

  /* ------------------------------------------------------------------------
     Storage & Utilities
     ------------------------------------------------------------------------ */
  function loadStampedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.stamps);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveStampedIds() {
    try {
      localStorage.setItem(STORAGE_KEYS.stamps, JSON.stringify([...state.stampedIds]));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2600);
  }

  function scrollToElement(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offset = window.scrollY + rect.top - 92;
    window.scrollTo({ top: Math.max(0, offset), behavior: 'smooth' });
  }

  function getFilteredInsects() {
    const q = state.searchQuery.trim().toLowerCase();
    return insects.filter((item) => {
      const matchesSeason =
        state.seasonFilter === 'all' || item.seasons.includes(state.seasonFilter);
      const matchesHabitat =
        state.habitatFilter === 'all' || item.habitatCategory === state.habitatFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.menuLabel.toLowerCase().includes(q) ||
        item.englishName.toLowerCase().includes(q) ||
        item.scientificName.toLowerCase().includes(q) ||
        item.habitat.toLowerCase().includes(q) ||
        item.diet.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchesSeason && matchesHabitat && matchesQuery;
    });
  }

  /* ------------------------------------------------------------------------
     Theme (Day / Night Firefly Mode)
     ------------------------------------------------------------------------ */
  function initTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === 'night') {
        document.documentElement.setAttribute('data-theme', 'night');
      }
    } catch {
      // Ignore
    }
  }

  function toggleTheme() {
    const isNight = document.documentElement.getAttribute('data-theme') === 'night';
    const next = isNight ? 'day' : 'night';
    if (next === 'night') {
      document.documentElement.setAttribute('data-theme', 'night');
      showToast('야간 반딧불 관찰 모드로 전환했어요 ✨');
    } else {
      document.documentElement.removeAttribute('data-theme');
      showToast('햇살 가득한 낮 도감 모드로 돌아왔어요 ☀');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
      // Ignore
    }
  }

  /* ------------------------------------------------------------------------
     Render Menus (Header Dropdown, Mobile Drawer, Hero Quick Pills, Catalog Tabs)
     ------------------------------------------------------------------------ */
  function renderMenus() {
    // 1. Header Dropdown Grid
    els.navInsectMenuGrid.innerHTML = insects
      .map((item) => {
        const selected = state.selectedInsectId === item.id ? 'is-selected' : '';
        return `
          <button type="button" class="dropdown-item ${selected}" role="menuitem" data-select-insect="${item.id}">
            <img src="${item.image}" alt="${escapeHtml(item.name)}" class="dropdown-thumb" loading="lazy" />
            <span class="dropdown-item-text">
              <span class="dropdown-item-menu">${escapeHtml(item.menuLabel)}</span>
              <span class="dropdown-item-species">${escapeHtml(item.name)}</span>
            </span>
          </button>
        `;
      })
      .join('');

    // 2. Mobile Drawer Menu
    const mobileChipsHtml = [
      `<button type="button" class="mobile-insect-chip ${state.selectedInsectId === null ? 'is-active' : ''}" data-select-insect="all">전체 보기</button>`,
      ...insects.map((item) => {
        const active = state.selectedInsectId === item.id ? 'is-active' : '';
        return `<button type="button" class="mobile-insect-chip ${active}" data-select-insect="${item.id}">${escapeHtml(item.menuLabel)}</button>`;
      })
    ].join('');
    els.mobileInsectMenu.innerHTML = mobileChipsHtml;

    // 3. Hero Quick Menu Pills
    els.heroQuickPills.innerHTML = insects
      .map(
        (item) =>
          `<button type="button" class="quick-pill" data-select-insect="${item.id}">${escapeHtml(item.menuLabel)}</button>`
      )
      .join('');

    // 4. Catalog Menu Bar Tabs (목록 · 곤충)
    const allTabActive = state.selectedInsectId === null ? 'is-active' : '';
    const tabsHtml = [
      `<button type="button" role="tab" aria-selected="${state.selectedInsectId === null}" class="catalog-tab ${allTabActive}" data-select-insect="all">전체 (${insects.length})</button>`,
      ...insects.map((item) => {
        const isActive = state.selectedInsectId === item.id;
        const stamped = state.stampedIds.has(item.id)
          ? '<span class="tab-check" title="관찰 완료">★</span>'
          : '';
        return `
          <button type="button" role="tab" aria-selected="${isActive}" class="catalog-tab ${isActive ? 'is-active' : ''}" data-select-insect="${item.id}">
            <span>${escapeHtml(item.menuLabel)}</span>${stamped}
          </button>
        `;
      })
    ].join('');
    els.catalogTabs.innerHTML = tabsHtml;
  }

  /* ------------------------------------------------------------------------
     Render Stamp Counters
     ------------------------------------------------------------------------ */
  function updateStampCounters() {
    const count = state.stampedIds.size;
    if (els.stampCountText) els.stampCountText.textContent = String(count);
    if (els.heroStampStat) els.heroStampStat.textContent = `${count} / ${insects.length}`;
  }

  /* ------------------------------------------------------------------------
     Render Specimen Detail Sheet
     ------------------------------------------------------------------------ */
  function renderSpecimenDetail() {
    if (!state.selectedInsectId) {
      els.specimenDetail.hidden = true;
      els.specimenDetail.innerHTML = '';
      return;
    }

    const index = insects.findIndex((i) => i.id === state.selectedInsectId);
    if (index === -1) {
      els.specimenDetail.hidden = true;
      return;
    }

    const item = insects[index];
    const prevItem = insects[(index - 1 + insects.length) % insects.length];
    const nextItem = insects[(index + 1) % insects.length];
    const isStamped = state.stampedIds.has(item.id);

    els.specimenDetail.hidden = false;
    els.specimenDetail.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-breadcrumb">
          <span>도감 목록</span>
          <span>›</span>
          <span>곤충</span>
          <span>›</span>
          <span>${escapeHtml(item.menuLabel)}</span>
          <span>›</span>
          <strong>${escapeHtml(item.name)}</strong>
        </div>
        <button type="button" class="detail-close-btn" data-select-insect="all">
          <span>✕</span>
          <span>전체 목록 보기</span>
        </button>
      </div>

      <div class="detail-layout">
        <div class="detail-media-col">
          <div class="detail-photo-frame">
            <img src="${item.image}" alt="${escapeHtml(item.name)} 사진 — ${escapeHtml(item.imageCaption)}" />
            <span class="plate-pill">PLATE NO. ${escapeHtml(item.plateNo)}</span>
            ${
              isStamped
                ? `<div class="stamped-seal" aria-label="관찰 완료 도장"><span>FIELD LOG</span><strong>관찰<br/>완료!</strong></div>`
                : ''
            }
            <button type="button" class="zoom-photo-btn" data-zoom-insect="${item.id}">
              🔍 사진 크게 보기
            </button>
          </div>
          <p class="detail-photo-caption">${escapeHtml(item.imageCaption)}</p>

          <button type="button" class="stamp-action-btn ${isStamped ? 'is-stamped' : ''}" data-toggle-stamp="${item.id}">
            <span>${isStamped ? '✓ 관찰 완료 도장을 찍었어요! (취소)' : '🌿 이 곤충을 관찰했어요 · 도장 찍기'}</span>
          </button>

          <div class="detail-conservation">
            ✦ ${escapeHtml(item.conservation)}
          </div>
        </div>

        <div class="detail-info-col">
          <div class="detail-badges">
            <span class="menu-category-pill">곤충 · ${escapeHtml(item.menuLabel)}</span>
            <span class="nickname-pill">${escapeHtml(item.badge)}</span>
            <span class="taxonomy-pill">${escapeHtml(item.taxonomy.order)} · ${escapeHtml(item.taxonomy.family)}</span>
          </div>

          <h2 class="detail-title">${escapeHtml(item.name)}</h2>
          <p class="detail-latin">
            ${escapeHtml(item.scientificName)}
            <span>(${escapeHtml(item.englishName)})</span>
          </p>

          <div class="facts-grid">
            <div class="fact-box">
              <span class="fact-label">몸길이 · 크기</span>
              <span class="fact-value">${escapeHtml(item.size)}</span>
            </div>
            <div class="fact-box">
              <span class="fact-label">만날 수 있는 시기</span>
              <span class="fact-value">${escapeHtml(item.seasonLabel)}</span>
            </div>
            <div class="fact-box">
              <span class="fact-label">주요 서식지</span>
              <span class="fact-value">${escapeHtml(item.habitat)}</span>
            </div>
            <div class="fact-box">
              <span class="fact-label">좋아하는 먹이</span>
              <span class="fact-value">${escapeHtml(item.diet)}</span>
            </div>
          </div>

          <div class="detail-block">
            <h3>우리나라 토종 곤충 이야기</h3>
            ${item.description.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>

          <div class="detail-block">
            <h3>생김새와 생태 핵심 포인트</h3>
            <ul class="feature-list">
              ${item.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
          </div>

          <aside class="yunseol-note">
            <div class="yunseol-note-head">
              <span aria-hidden="true">✎</span>
              <span>윤설이의 관찰 노트</span>
            </div>
            <p>${escapeHtml(item.yunseolNote)}</p>
          </aside>

          <div class="detail-nav-footer">
            <button type="button" class="detail-nav-btn" data-select-insect="${prevItem.id}">
              ← 이전: ${escapeHtml(prevItem.menuLabel)} (${escapeHtml(prevItem.name)})
            </button>
            <button type="button" class="detail-nav-btn" data-select-insect="${nextItem.id}">
              다음: ${escapeHtml(nextItem.menuLabel)} (${escapeHtml(nextItem.name)}) →
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Render Specimen Cards Grid
     ------------------------------------------------------------------------ */
  function renderSpecimenGrid() {
    const list = getFilteredInsects();

    if (els.resultCountText) {
      els.resultCountText.textContent =
        list.length === insects.length
          ? `총 ${list.length}종의 토종 곤충`
          : `검색·필터 결과 ${list.length}종 / 전체 ${insects.length}종`;
    }

    if (list.length === 0) {
      els.specimenGrid.innerHTML = '';
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    els.specimenGrid.innerHTML = list
      .map((item) => {
        const isSelected = state.selectedInsectId === item.id;
        const isStamped = state.stampedIds.has(item.id);
        return `
          <article
            class="specimen-card ${isSelected ? 'is-selected' : ''}"
            tabindex="0"
            role="button"
            aria-label="${escapeHtml(item.menuLabel)} — ${escapeHtml(item.name)} 도감 자세히 보기"
            data-select-insect="${item.id}"
          >
            <div class="card-media">
              <img src="${item.image}" alt="${escapeHtml(item.name)} 사진" loading="lazy" />
              <span class="card-plate">NO.${escapeHtml(item.plateNo)}</span>
              ${isStamped ? '<span class="card-stamped-badge">✓ 관찰 완료</span>' : ''}
            </div>
            <div class="card-body">
              <div class="card-top-meta">
                <span class="card-menu-tag">${escapeHtml(item.menuLabel)}</span>
                <span class="card-season-text">${escapeHtml(item.seasonLabel)}</span>
              </div>
              <h3 class="card-title">${escapeHtml(item.name)}</h3>
              <p class="card-latin">${escapeHtml(item.scientificName)}</p>
              <p class="card-summary">${escapeHtml(item.summary)}</p>
              <div class="card-footer">
                <span class="card-habitat">📍 ${escapeHtml(item.habitatName)}</span>
                <span class="card-cta">도감 보기 →</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     Render Seasonal Calendar Matrix
     ------------------------------------------------------------------------ */
  function renderCalendar() {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    const headRow = `
      <div class="cal-row cal-head">
        <div class="cal-name-col">토종 곤충</div>
        ${months.map((m) => `<div>${m}월</div>`).join('')}
      </div>
    `;

    const rows = insects
      .map((item) => {
        const cells = months
          .map((m) => {
            const active = item.activeMonths.includes(m);
            let seasonClass = '';
            if (active) {
              if (m >= 3 && m <= 5) seasonClass = 'is-active is-spring';
              else if (m >= 6 && m <= 8) seasonClass = 'is-active is-summer';
              else seasonClass = 'is-active is-autumn';
            }
            return `<div class="cal-cell ${seasonClass}" title="${escapeHtml(item.name)} ${m}월 ${active ? '활동 시기' : '휴식/월동'}"></div>`;
          })
          .join('');

        return `
          <div class="cal-row cal-insect" role="button" tabindex="0" data-select-insect="${item.id}" aria-label="${escapeHtml(item.name)} 도감 열기">
            <div class="cal-name-col">
              <img src="${item.image}" alt="" class="cal-thumb" loading="lazy" />
              <div class="cal-name-text">
                <strong>${escapeHtml(item.name)}</strong>
                <span>${escapeHtml(item.menuLabel)} · ${escapeHtml(item.seasonLabel)}</span>
              </div>
            </div>
            ${cells}
          </div>
        `;
      })
      .join('');

    els.calendarMatrix.innerHTML = headRow + rows;
  }

  /* ------------------------------------------------------------------------
     Render Interactive Quiz
     ------------------------------------------------------------------------ */
  function renderQuiz() {
    const total = quizItems.length;
    const { currentIndex, score, answered, selectedOption, finished } = state.quiz;

    if (finished) {
      els.quizStepLabel.textContent = '퀴즈 완료!';
      els.quizScoreLabel.textContent = `최종 점수 ${score} / ${total}`;
      els.quizProgressFill.style.width = '100%';

      const title =
        score === total
          ? '최고예요! 명예 우리나라 토종 곤충 박사!'
          : score >= 3
            ? '멋져요! 자연을 사랑하는 토종 곤충 탐험가!'
            : '좋은 시작이에요! 도감을 한 번 더 살펴볼까요?';

      els.quizCard.innerHTML = `
        <div class="quiz-certificate">
          <div class="cert-medal" aria-hidden="true">${score === total ? '🏆' : score >= 3 ? '🌿' : '🔎'}</div>
          <h3>${escapeHtml(title)}</h3>
          <p>
            총 ${total}문제 중 <strong>${score}문제</strong>를 맞혔어요.<br />
            조윤설의 우리나라 토종 생물 도감과 함께 우리 자연을 더 많이 아껴 주세요!
          </p>
          <button type="button" class="btn-primary" id="quizRestartBtn">퀴즈 다시 도전하기</button>
        </div>
      `;
      return;
    }

    const q = quizItems[currentIndex];
    els.quizStepLabel.textContent = `문제 ${currentIndex + 1} / ${total}`;
    els.quizScoreLabel.textContent = `현재 점수 ${score}점`;
    els.quizProgressFill.style.width = `${((currentIndex + 1) / total) * 100}%`;

    const letters = ['A', 'B', 'C', 'D'];
    const optionsHtml = q.options
      .map((opt, idx) => {
        let statusClass = '';
        if (answered) {
          if (idx === q.answerIndex) statusClass = 'is-correct';
          else if (idx === selectedOption) statusClass = 'is-wrong';
        }
        return `
          <button
            type="button"
            class="quiz-option-btn ${statusClass}"
            data-quiz-option="${idx}"
            ${answered ? 'disabled' : ''}
          >
            <span class="option-index">${letters[idx]}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `;
      })
      .join('');

    const feedbackHtml = answered
      ? `
        <div class="quiz-feedback">
          <strong>${selectedOption === q.answerIndex ? '정답이에요! 🎉' : `아쉬워요! 정답은 "${escapeHtml(q.options[q.answerIndex])}"입니다.`}</strong>
          <p>${escapeHtml(q.explanation)}</p>
          <button type="button" class="btn-primary" id="quizNextBtn">
            ${currentIndex + 1 < total ? '다음 문제로 →' : '결과 확인하기 →'}
          </button>
        </div>
      `
      : '';

    els.quizCard.innerHTML = `
      <span class="quiz-q-badge">QUESTION 0${currentIndex + 1}</span>
      <h3 class="quiz-question">${escapeHtml(q.question)}</h3>
      <div class="quiz-options">${optionsHtml}</div>
      ${feedbackHtml}
    `;
  }

  /* ------------------------------------------------------------------------
     Actions
     ------------------------------------------------------------------------ */
  function selectInsect(id, { shouldScroll = true, updateHash = true } = {}) {
    closeDropdown();
    closeMobileDrawer();

    if (id === 'all' || !id) {
      state.selectedInsectId = null;
      if (updateHash && window.location.hash.startsWith('#insect/')) {
        history.replaceState(null, '', '#encyclopedia');
      }
    } else {
      const exists = insects.some((i) => i.id === id);
      if (!exists) return;
      state.selectedInsectId = id;
      if (updateHash) {
        history.replaceState(null, '', `#insect/${id}`);
      }
    }

    renderMenus();
    renderSpecimenDetail();
    renderSpecimenGrid();

    if (shouldScroll) {
      if (state.selectedInsectId) {
        scrollToElement(els.specimenDetail);
      } else {
        scrollToElement(document.getElementById('encyclopedia'));
      }
    }
  }

  function toggleStamp(id) {
    const item = insects.find((i) => i.id === id);
    if (!item) return;

    if (state.stampedIds.has(id)) {
      state.stampedIds.delete(id);
      showToast(`${item.name} 관찰 도장을 취소했어요.`);
    } else {
      state.stampedIds.add(id);
      showToast(`${item.name} 관찰 완료 도장을 꾹 찍었어요! 🌿`);
    }

    saveStampedIds();
    updateStampCounters();
    renderMenus();
    renderSpecimenDetail();
    renderSpecimenGrid();
  }

  function openLightbox(id) {
    const item = insects.find((i) => i.id === id);
    if (!item) return;
    els.lightboxImg.src = item.image;
    els.lightboxImg.alt = `${item.name} 큰 사진`;
    els.lightboxCaption.textContent = `${item.name} (${item.scientificName}) — ${item.imageCaption}`;
    els.lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    els.lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  function openDropdown() {
    els.insectDropdown.classList.add('is-open');
    els.insectMenuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeDropdown() {
    els.insectDropdown.classList.remove('is-open');
    els.insectMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function closeMobileDrawer() {
    els.mobileDrawer.hidden = true;
    els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function resetFilters() {
    state.searchQuery = '';
    state.seasonFilter = 'all';
    state.habitatFilter = 'all';
    els.searchInput.value = '';
    els.searchClearBtn.hidden = true;

    els.seasonFilterChips.querySelectorAll('.filter-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.season === 'all');
    });
    els.habitatFilterChips.querySelectorAll('.filter-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.habitat === 'all');
    });

    renderSpecimenGrid();
  }

  function syncFromHash() {
    const hash = window.location.hash;
    if (hash.startsWith('#insect/')) {
      const targetId = hash.replace('#insect/', '');
      if (insects.some((i) => i.id === targetId)) {
        selectInsect(targetId, { shouldScroll: true, updateHash: false });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Scroll shadow on header
    window.addEventListener(
      'scroll',
      () => {
        els.header.classList.toggle('is-scrolled', window.scrollY > 12);
      },
      { passive: true }
    );

    // Header Dropdown toggle
    els.insectMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = els.insectDropdown.classList.contains('is-open');
      if (isOpen) closeDropdown();
      else openDropdown();
    });

    document.addEventListener('click', (e) => {
      if (!els.insectDropdown.contains(e.target)) {
        closeDropdown();
      }
    });

    // Mobile drawer toggle
    els.mobileMenuBtn.addEventListener('click', () => {
      const willOpen = els.mobileDrawer.hidden;
      els.mobileDrawer.hidden = !willOpen;
      els.mobileMenuBtn.setAttribute('aria-expanded', String(willOpen));
    });

    // Delegated click handler for insect selection, stamps, zoom, and quiz
    document.addEventListener('click', (e) => {
      const selectTarget = e.target.closest('[data-select-insect]');
      if (selectTarget) {
        selectInsect(selectTarget.dataset.selectInsect);
        return;
      }

      const stampTarget = e.target.closest('[data-toggle-stamp]');
      if (stampTarget) {
        toggleStamp(stampTarget.dataset.toggleStamp);
        return;
      }

      const zoomTarget = e.target.closest('[data-zoom-insect]');
      if (zoomTarget) {
        openLightbox(zoomTarget.dataset.zoomInsect);
        return;
      }

      const quizOption = e.target.closest('[data-quiz-option]');
      if (quizOption && !state.quiz.answered) {
        const chosen = Number(quizOption.dataset.quizOption);
        state.quiz.answered = true;
        state.quiz.selectedOption = chosen;
        if (chosen === quizItems[state.quiz.currentIndex].answerIndex) {
          state.quiz.score += 1;
        }
        renderQuiz();
        return;
      }

      if (e.target.id === 'quizNextBtn') {
        if (state.quiz.currentIndex + 1 < quizItems.length) {
          state.quiz.currentIndex += 1;
          state.quiz.answered = false;
          state.quiz.selectedOption = null;
        } else {
          state.quiz.finished = true;
        }
        renderQuiz();
        return;
      }

      if (e.target.id === 'quizRestartBtn') {
        state.quiz = {
          currentIndex: 0,
          score: 0,
          answered: false,
          selectedOption: null,
          finished: false
        };
        renderQuiz();
        return;
      }

      if (e.target.closest('[data-mobile-close]')) {
        closeMobileDrawer();
      }
    });

    // Keyboard activation for cards & calendar rows
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDropdown();
        closeMobileDrawer();
        if (!els.lightbox.hidden) closeLightbox();
        return;
      }

      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-select-insect]')) {
        e.preventDefault();
        selectInsect(e.target.dataset.selectInsect);
      }
    });

    // Search Input
    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      els.searchClearBtn.hidden = !state.searchQuery;
      renderSpecimenGrid();
    });

    els.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        scrollToElement(document.getElementById('encyclopedia'));
      }
    });

    els.searchClearBtn.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      els.searchClearBtn.hidden = true;
      renderSpecimenGrid();
      els.searchInput.focus();
    });

    // Season Filter Chips
    els.seasonFilterChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-season]');
      if (!btn) return;
      state.seasonFilter = btn.dataset.season;
      els.seasonFilterChips.querySelectorAll('.filter-chip').forEach((chip) => {
        chip.classList.toggle('is-active', chip === btn);
      });
      renderSpecimenGrid();
    });

    // Habitat Filter Chips
    els.habitatFilterChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-habitat]');
      if (!btn) return;
      state.habitatFilter = btn.dataset.habitat;
      els.habitatFilterChips.querySelectorAll('.filter-chip').forEach((chip) => {
        chip.classList.toggle('is-active', chip === btn);
      });
      renderSpecimenGrid();
    });

    // Reset Filters
    els.resetFiltersBtn.addEventListener('click', resetFilters);

    // Stamp Summary Button
    els.stampSummaryBtn.addEventListener('click', () => {
      const count = state.stampedIds.size;
      if (count === 0) {
        showToast('곤충 도감에서 "도장 찍기"를 눌러 나만의 관찰 기록을 모아보세요!');
      } else if (count === insects.length) {
        showToast(`대단해요! 우리나라 토종 곤충 ${insects.length}종을 모두 관찰했어요 🏆`);
      } else {
        showToast(`지금까지 ${count}종의 토종 곤충에 관찰 도장을 찍었어요! (${insects.length - count}종 남음)`);
      }
      scrollToElement(document.getElementById('encyclopedia'));
    });

    // Theme Toggle
    els.themeToggleBtn.addEventListener('click', toggleTheme);

    // Lightbox Close
    els.lightboxBackdrop.addEventListener('click', closeLightbox);
    els.lightboxCloseBtn.addEventListener('click', closeLightbox);

    // Hash Navigation
    window.addEventListener('hashchange', syncFromHash);
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function init() {
    initTheme();
    updateStampCounters();
    renderMenus();
    renderSpecimenDetail();
    renderSpecimenGrid();
    renderCalendar();
    renderQuiz();
    bindEvents();
    syncFromHash();
  }

  init();
})();
