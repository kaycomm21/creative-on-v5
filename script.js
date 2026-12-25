// ============================================================
// Creative ON v5 Stage Monograph - 인터랙션 엔진
// ============================================================
(function () {
  "use strict";

  var SITE = window.SITE || {};
  var OPT_MAP = window.OPT_MAP || {};
  var IMG_DIMS = window.IMG_DIMS || {};
  var PROJECTS = window.PROJECTS || [];
  var ARCHIVE = window.ARCHIVE || [];
  var CAREER = window.CAREER || [];
  var SERVICES = window.SERVICES || [];
  var PROCESS_STEPS = window.PROCESS_STEPS || [];
  var FAQS = window.FAQS || [];

  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var desktopMQ = window.matchMedia ? window.matchMedia("(min-width: 960px)") : { matches: true };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function imgOpt(name) {
    return "assets/img/" + (OPT_MAP[name] || name) + ".webp";
  }
  function imgThumb(name) {
    return "assets/img/" + name + "-t.webp";
  }
  function imgFull(name) {
    return "assets/img/" + name + ".webp";
  }
  function imgWH(name) {
    var d = IMG_DIMS[name];
    return d ? ' width="' + d[0] + '" height="' + d[1] + '"' : "";
  }

  // 비차단 웹폰트 활성화 (LCP 체인 분리)
  function activateFonts() {
    var link = $("#fontCss");
    if (!link) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        link.media = "all";
      });
    });
  }

  // 토스트 알림
  var toastTimer = null;
  function showToast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-show"); }, 2600);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMsg || "복사했습니다.");
      }).catch(function () { fallbackCopy(text, okMsg); });
    } else {
      fallbackCopy(text, okMsg);
    }
  }
  function fallbackCopy(text, okMsg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast(okMsg || "복사했습니다."); } catch (e) {}
    document.body.removeChild(ta);
  }

  // ===== 1. 테마 전환 (Daylight <-> Stage Blackout) =====
  function initTheme() {
    var btn = $("#themeToggle");
    var label = $("#themeLabel");
    var meta = $("#themeColor");
    if (!btn) return;

    function sync() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      if (label) label.textContent = dark ? "조명" : "암전";
      if (meta) meta.setAttribute("content", dark ? "#0E0E0D" : "#F4F1EA");
    }
    sync();
    btn.addEventListener("click", function () {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (dark) {
        document.documentElement.removeAttribute("data-theme");
        try { localStorage.setItem("co_v5_theme", "light"); } catch (e) {}
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        try { localStorage.setItem("co_v5_theme", "dark"); } catch (e) {}
      }
      sync();
    });
  }

  // ===== 2. 모바일 메뉴 =====
  function initMobileMenu() {
    var burger = $("#navBurger");
    var menu = $("#mobileMenu");
    if (!burger || !menu) return;

    function setOpen(open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
      menu.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
    }
    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    window.addEventListener("resize", function () {
      if (desktopMQ.matches && !menu.hidden) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) {
        setOpen(false);
        burger.focus();
      }
    });
  }

  // ===== 3. 히어로 슬라이더 (LCP 보호 지연 로딩) =====
  var heroSlidesData = PROJECTS.filter(function (p) { return p.hero; }).slice(0, 6);
  // 1번 정적 이미지(parkmusic-01)를 맨 앞에 배치해 초기 LCP와 일치
  heroSlidesData.sort(function (a, b) {
    if (a.id === "parkmusic-2023") return -1;
    if (b.id === "parkmusic-2023") return 1;
    return 0;
  });

  var heroIdx = 0;
  var heroPaused = false;
  var heroTimer = null;
  var heroImgs = [];

  function initHero() {
    var wrap = $("#heroSlides");
    if (!wrap || !heroSlidesData.length) return;

    var firstImg = $(".stage-slide", wrap);
    heroImgs = [firstImg];

    for (var i = 1; i < heroSlidesData.length; i++) {
      var p = heroSlidesData[i];
      var im = document.createElement("img");
      im.className = "stage-slide";
      im.setAttribute("data-src", imgOpt(p.cover));
      im.alt = p.title + " 현장";
      im.decoding = "async";
      var key = OPT_MAP[p.cover] || p.cover;
      if (IMG_DIMS[key]) {
        im.width = IMG_DIMS[key][0];
        im.height = IMG_DIMS[key][1];
      }
      wrap.appendChild(im);
      heroImgs.push(im);
    }

    function ensureSrc(idx) {
      var im = heroImgs[idx];
      if (!im) return;
      var ds = im.getAttribute("data-src");
      if (ds && !im.getAttribute("src")) {
        im.setAttribute("src", ds);
        im.removeAttribute("data-src");
      }
    }

    function show(next) {
      heroIdx = (next + heroSlidesData.length) % heroSlidesData.length;
      ensureSrc(heroIdx);
      heroImgs.forEach(function (im, k) {
        im.classList.toggle("is-active", k === heroIdx);
      });
      var cur = heroSlidesData[heroIdx];
      var num = $("#heroNum");
      var cl = $("#heroClient");
      var ti = $("#heroTitle");
      if (num) num.textContent = "0" + (heroIdx + 1) + " / 0" + heroSlidesData.length;
      if (cl) cl.textContent = cur.client;
      if (ti) ti.textContent = cur.title;
      // 다음 장면 미리 준비
      ensureSrc((heroIdx + 1) % heroSlidesData.length);
    }

    function startTimer() {
      clearInterval(heroTimer);
      if (heroPaused || reduceMQ.matches) return;
      heroTimer = setInterval(function () { show(heroIdx + 1); }, 6000);
    }

    var prevBtn = $("#heroPrev");
    var nextBtn = $("#heroNext");
    var pauseBtn = $("#heroPause");
    var openBtn = $("#heroOpen");

    if (prevBtn) prevBtn.addEventListener("click", function () { show(heroIdx - 1); startTimer(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(heroIdx + 1); startTimer(); });
    if (pauseBtn) {
      if (reduceMQ.matches) {
        heroPaused = true;
        pauseBtn.setAttribute("aria-pressed", "true");
        pauseBtn.setAttribute("aria-label", "자동 전환 재생");
        pauseBtn.textContent = "▶";
      }
      pauseBtn.addEventListener("click", function () {
        heroPaused = !heroPaused;
        pauseBtn.setAttribute("aria-pressed", heroPaused ? "true" : "false");
        pauseBtn.setAttribute("aria-label", heroPaused ? "자동 전환 재생" : "자동 전환 일시정지");
        pauseBtn.textContent = heroPaused ? "▶" : "❚❚";
        startTimer();
      });
    }
    if (openBtn) {
      openBtn.addEventListener("click", function () {
        var cur = heroSlidesData[heroIdx];
        if (cur) openProjectModal(cur.id);
      });
    }

    show(0);
    startTimer();
  }

  // ===== 4. 발주처 스트립 =====
  function initClients() {
    var track = $("#clientsTrack");
    var sec = $(".clients");
    var pauseBtn = $("#clientsPause");
    if (!track) return;

    var seen = {};
    var clients = [];
    PROJECTS.forEach(function (p) {
      p.client.split(",").forEach(function (c) {
        var name = c.trim();
        if (name && !seen[name]) {
          seen[name] = true;
          clients.push(name);
        }
      });
    });

    function buildGroup(isClone) {
      var html = "";
      clients.forEach(function (name) {
        html += '<span class="clients__item"' + (isClone ? ' aria-hidden="true"' : "") + ">" + esc(name) + "</span>";
        html += '<span class="clients__sep" aria-hidden="true">●</span>';
      });
      return html;
    }
    track.innerHTML = buildGroup(false) + buildGroup(true);

    if (pauseBtn && sec) {
      var paused = reduceMQ.matches;
      function sync() {
        sec.classList.toggle("is-paused", paused);
        pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
        pauseBtn.setAttribute("aria-label", paused ? "발주처 목록 흐르기 재생" : "발주처 목록 흐르기 일시정지");
        pauseBtn.textContent = paused ? "▶" : "❚❚";
      }
      sync();
      pauseBtn.addEventListener("click", function () {
        paused = !paused;
        sync();
      });
    }
  }

  // ===== 5. 매니페스토 단어 분리 =====
  var manifestoWords = [];
  function initManifesto() {
    var el = $("#manifesto");
    if (!el) return;
    var text = el.textContent.replace(/\s+/g, " ").trim();
    var parts = text.split(" ");
    el.innerHTML = parts.map(function (w) {
      return '<span class="w">' + esc(w) + "</span>";
    }).join(" ");
    manifestoWords = $$(".w", el);
    if (reduceMQ.matches) {
      manifestoWords.forEach(function (w) { w.classList.add("is-lit"); });
    }
  }

  // ===== 6. 맡는 일 4영역 =====
  function initServices() {
    var list = $("#srvList");
    var img = $("#srvImg");
    var cap = $("#srvCap");
    if (!list || !SERVICES.length) return;

    list.innerHTML = SERVICES.map(function (s, i) {
      return (
        '<button class="srv-row' + (i === 0 ? " is-active" : "") + '" type="button" data-idx="' + i + '" data-filter="' + esc(s.filter) + '">' +
        '<span class="srv-row__num">(' + esc(s.num) + ")</span>" +
        '<span>' +
        '<span class="srv-row__title">' + esc(s.title) + "</span>" +
        '<span class="srv-row__tag">' + esc(s.tag) + "</span>" +
        '<span class="srv-row__desc">' + esc(s.desc) + "</span>" +
        "</span>" +
        '<span class="srv-row__arrow" aria-hidden="true">→</span>' +
        "</button>"
      );
    }).join("");

    var rows = $$(".srv-row", list);
    function activate(i) {
      var s = SERVICES[i];
      if (!s) return;
      rows.forEach(function (r, k) { r.classList.toggle("is-active", k === i); });
      if (img) {
        var nextSrc = imgOpt(s.img);
        if (img.getAttribute("src") !== nextSrc) {
          img.setAttribute("src", nextSrc);
          var key = OPT_MAP[s.img] || s.img;
          if (IMG_DIMS[key]) {
            img.width = IMG_DIMS[key][0];
            img.height = IMG_DIMS[key][1];
          }
          img.alt = s.title + " 관련 현장 무대";
        }
      }
      if (cap) cap.textContent = "(" + s.num + ") " + s.title + " · " + s.tag;
    }

    rows.forEach(function (btn, i) {
      btn.addEventListener("mouseenter", function () { activate(i); });
      btn.addEventListener("focus", function () { activate(i); });
      btn.addEventListener("click", function () {
        activate(i);
        setWorkView("editorial");
        setWorkFilter(SERVICES[i].filter);
        var w = $("#work");
        if (w) w.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth" });
      });
    });
  }

  // ===== 7. 현장 기록 26건 통합 & 3-View 스위처 =====
  var workView = "editorial";
  var workFilter = "all";
  var ALL_ITEMS = [];

  function buildUnifiedItems() {
    var list = [];
    PROJECTS.forEach(function (p) {
      list.push({
        kind: "photo",
        id: p.id,
        year: String(p.year),
        month: p.month || "00",
        title: p.title,
        client: p.client,
        role: p.role,
        tag: "화보 기록",
        what: p.what || [],
        cover: p.cover,
        hook: p.hook
      });
    });
    ARCHIVE.forEach(function (a, i) {
      list.push({
        kind: "archive",
        id: "arc-" + i,
        year: String(a[0]),
        month: "00",
        title: a[1],
        client: "",
        role: a[2],
        tag: a[3],
        what: [],
        cover: "",
        hook: ""
      });
    });
    list.sort(function (x, y) {
      if (y.year !== x.year) return Number(y.year) - Number(x.year);
      if (x.kind !== y.kind) return x.kind === "photo" ? -1 : 1;
      return y.month.localeCompare(x.month);
    });
    ALL_ITEMS = list;
  }

  var FILTERS_BY_VIEW = {
    editorial: [
      ["all", "전체 9"],
      ["festival", "축제"],
      ["show", "공연"],
      ["ceremony", "기념식"],
      ["corp", "기업행사"]
    ],
    index: [
      ["all", "전체 26"],
      ["photo", "화보 기록 9"],
      ["현장연출", "현장연출"],
      ["기획/운영", "기획/운영"],
      ["입찰", "입찰"]
    ],
    timeline: [
      ["all", "전체 연도"],
      ["2025", "2025"],
      ["2024", "2024"],
      ["2023", "2023"],
      ["2022", "2022"],
      ["2021", "2021"],
      ["2020", "2020"],
      ["2019", "2019"]
    ]
  };

  function renderWorkFilters() {
    var box = $("#workFilters");
    if (!box) return;
    var defs = FILTERS_BY_VIEW[workView] || FILTERS_BY_VIEW.editorial;
    box.innerHTML = defs.map(function (d) {
      var on = workFilter === d[0];
      return '<button class="f-chip' + (on ? " is-on" : "") + '" type="button" data-f="' + esc(d[0]) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(d[1]) + "</button>";
    }).join("");
    $$(".f-chip", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        setWorkFilter(btn.getAttribute("data-f"));
      });
    });
  }

  function renderEditorial() {
    var grid = $("#workEditorial");
    if (!grid) return;
    var items = PROJECTS.filter(function (p) {
      return workFilter === "all" || (p.what && p.what.indexOf(workFilter) !== -1);
    });
    grid.innerHTML = items.map(function (p, i) {
      var wide = workFilter === "all" && (i === 0 || i === 3 || i === 6);
      var src = wide ? imgOpt(p.cover) : imgThumb(p.cover);
      var dimKey = wide ? (OPT_MAP[p.cover] || p.cover) : (p.cover + "-t");
      return (
        '<button class="ed-card' + (wide ? " ed-card--wide" : "") + ' reveal is-in" type="button" data-open="' + esc(p.id) + '">' +
        '<div class="ed-card__media">' +
        '<img src="' + esc(src) + '"' + imgWH(dimKey) + ' alt="' + esc(p.title) + ' 현장" loading="lazy" decoding="async">' +
        "</div>" +
        '<div class="ed-card__top">' +
        '<span class="ed-card__client">' + esc(p.client) + "</span>" +
        "<span>" + esc(p.year + "." + p.month) + "</span>" +
        "</div>" +
        '<p class="ed-card__hook">' + esc(p.hook) + "</p>" +
        '<div class="ed-card__meta">' +
        '<span class="ed-card__title">' + esc(p.title) + "</span>" +
        '<span class="ed-card__role">' + esc(p.role) + "</span>" +
        "</div>" +
        "</button>"
      );
    }).join("");
    $$("[data-open]", grid).forEach(function (btn) {
      btn.addEventListener("click", function () {
        openProjectModal(btn.getAttribute("data-open"));
      });
    });
  }

  function renderIndex() {
    var box = $("#workIndex");
    if (!box) return;
    var items = ALL_ITEMS.filter(function (it) {
      if (workFilter === "all") return true;
      if (workFilter === "photo") return it.kind === "photo";
      return it.tag === workFilter;
    });
    box.innerHTML = items.map(function (it) {
      var isPhoto = it.kind === "photo";
      var openTag = isPhoto ? '<button class="idx-row" type="button" data-open="' + esc(it.id) + '" data-cover="' + esc(it.cover) + '" data-label="' + esc(it.title) + '">' : '<div class="idx-row">';
      var closeTag = isPhoto ? "</button>" : "</div>";
      return (
        openTag +
        '<span class="idx-row__yr">' + esc(it.year) + "</span>" +
        '<span class="idx-row__main">' +
        '<span class="idx-row__title">' + esc(it.title) + "</span>" +
        (isPhoto ? '<span class="idx-row__photo-mark">화보 →</span>' : "") +
        (it.client ? '<span class="idx-row__client">' + esc(it.client) + "</span>" : "") +
        "</span>" +
        '<span class="idx-row__role">' + esc(it.role) + "</span>" +
        '<span class="idx-row__tag">' + esc(it.tag) + "</span>" +
        closeTag
      );
    }).join("");

    var preview = $("#idxPreview");
    var pImg = $("#idxPreviewImg");
    var pCap = $("#idxPreviewCap");

    $$("[data-open]", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        openProjectModal(btn.getAttribute("data-open"));
      });
      if (preview && pImg && pCap) {
        function showPrev() {
          if (!desktopMQ.matches) return;
          var cov = btn.getAttribute("data-cover");
          pImg.src = imgThumb(cov);
          pCap.textContent = btn.getAttribute("data-label");
          preview.classList.add("is-show");
        }
        function hidePrev() {
          preview.classList.remove("is-show");
        }
        btn.addEventListener("mouseenter", showPrev);
        btn.addEventListener("focus", showPrev);
        btn.addEventListener("mouseleave", hidePrev);
        btn.addEventListener("blur", hidePrev);
      }
    });
  }

  function renderTimeline() {
    var box = $("#workTimeline");
    if (!box) return;
    var groups = {};
    var years = [];
    ALL_ITEMS.forEach(function (it) {
      if (workFilter !== "all" && it.year !== workFilter) return;
      if (!groups[it.year]) {
        groups[it.year] = [];
        years.push(it.year);
      }
      groups[it.year].push(it);
    });
    box.innerHTML = years.map(function (yr) {
      var rows = groups[yr].map(function (it) {
        var isPhoto = it.kind === "photo";
        var openTag = isPhoto ? '<button class="tl-item" type="button" data-open="' + esc(it.id) + '">' : '<div class="tl-item">';
        var closeTag = isPhoto ? "</button>" : "</div>";
        var thumb = isPhoto
          ? '<img class="tl-item__thumb" src="' + esc(imgThumb(it.cover)) + '"' + imgWH(it.cover + "-t") + ' alt="" loading="lazy" decoding="async">'
          : "";
        return (
          openTag +
          thumb +
          '<span class="tl-item__body">' +
          '<span class="tl-item__title">' + esc(it.title) + "</span>" +
          '<span class="tl-item__sub" style="display:block">' + esc((it.client ? it.client + " · " : "") + it.role) + "</span>" +
          "</span>" +
          '<span class="tl-item__badge">' + esc(isPhoto ? "화보 보기 →" : it.tag) + "</span>" +
          closeTag
        );
      }).join("");
      return (
        '<div class="tl-group">' +
        '<h3 class="tl-year">' + esc(yr) + "</h3>" +
        '<div class="tl-items">' + rows + "</div>" +
        "</div>"
      );
    }).join("");

    $$("[data-open]", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        openProjectModal(btn.getAttribute("data-open"));
      });
    });
  }

  function setWorkFilter(f) {
    workFilter = f;
    renderWorkFilters();
    if (workView === "editorial") renderEditorial();
    else if (workView === "index") renderIndex();
    else renderTimeline();
  }

  function setWorkView(view) {
    workView = view;
    workFilter = "all";
    var preview = $("#idxPreview");
    if (preview) preview.classList.remove("is-show");

    $$(".view-tab").forEach(function (tab) {
      var active = tab.getAttribute("data-view") === view;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    var pe = $("#panelEditorial");
    var pi = $("#panelIndex");
    var pt = $("#panelTimeline");
    if (pe) pe.hidden = view !== "editorial";
    if (pi) pi.hidden = view !== "index";
    if (pt) pt.hidden = view !== "timeline";

    renderWorkFilters();
    if (view === "editorial") renderEditorial();
    else if (view === "index") renderIndex();
    else renderTimeline();
  }

  function initWork() {
    buildUnifiedItems();
    $$(".view-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        setWorkView(tab.getAttribute("data-view"));
      });
    });
    setWorkView("editorial");
  }

  // ===== 8. 일하는 순서 6단계 =====
  var procIdx = 0;
  var procStepEls = [];
  var procImgTimer = null;
  function setProcessStep(idx) {
    if (idx === procIdx && $("#procOuts") && $("#procOuts").children.length) return;
    var s = PROCESS_STEPS[idx];
    if (!s) return;
    procIdx = idx;
    procStepEls.forEach(function (li, k) {
      li.classList.toggle("is-active", k === idx);
    });
    var num = $("#procNum");
    var en = $("#procEn");
    var ti = $("#procTitle");
    var img = $("#procImg");
    var outs = $("#procOuts");
    if (num) num.textContent = s.num + " / 0" + PROCESS_STEPS.length;
    if (en) en.textContent = s.en;
    if (ti) ti.textContent = s.title;
    if (img) {
      clearTimeout(procImgTimer);
      var targetStep = s;
      procImgTimer = setTimeout(function () {
        var src = imgThumb(targetStep.img);
        if (img.getAttribute("src") !== src) {
          img.setAttribute("src", src);
          var d = IMG_DIMS[targetStep.img + "-t"];
          if (d) { img.width = d[0]; img.height = d[1]; }
          img.alt = targetStep.title + " 단계 현장 사진";
        }
      }, 90);
    }
    if (outs) {
      outs.innerHTML = s.outputs.map(function (o) {
        return "<span>" + esc(o) + "</span>";
      }).join("");
    }
  }

  function initProcess() {
    var list = $("#procSteps");
    if (!list || !PROCESS_STEPS.length) return;
    list.innerHTML = PROCESS_STEPS.map(function (s, i) {
      return (
        '<li class="proc-step' + (i === 0 ? " is-active" : "") + '" data-step="' + i + '">' +
        '<button class="proc-step__btn" type="button">' +
        '<span class="proc-step__num">(' + esc(s.num) + ")</span>" +
        '<span>' +
        '<span class="proc-step__en">' + esc(s.en) + "</span>" +
        '<span class="proc-step__title">' + esc(s.title) + "</span>" +
        '<span class="proc-step__desc">' + esc(s.desc) + "</span>" +
        "</span>" +
        "</button>" +
        "</li>"
      );
    }).join("");
    procStepEls = $$(".proc-step", list);
    procStepEls.forEach(function (li, i) {
      var btn = $("button", li);
      if (btn) btn.addEventListener("click", function () { setProcessStep(i); });
    });
    setProcessStep(0);
  }

  // ===== 9. FAQ 아코디언 =====
  function initFaq() {
    var box = $("#faqList");
    if (!box || !FAQS.length) return;
    box.innerHTML = FAQS.map(function (f, i) {
      var id = "faqAns" + i;
      return (
        '<div class="faq-item">' +
        '<button class="faq-q" type="button" aria-expanded="false" aria-controls="' + id + '">' +
        "<span>" + esc(f.q) + "</span>" +
        '<span class="faq-plus" aria-hidden="true"></span>' +
        "</button>" +
        '<div class="faq-a" id="' + id + '" hidden>' +
        "<p>" + esc(f.a) + "</p>" +
        "</div>" +
        "</div>"
      );
    }).join("");
    var btns = $$(".faq-q", box);
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        btns.forEach(function (b) {
          b.setAttribute("aria-expanded", "false");
          var panel = $("#" + b.getAttribute("aria-controls"));
          if (panel) panel.hidden = true;
        });
        if (!open) {
          btn.setAttribute("aria-expanded", "true");
          var target = $("#" + btn.getAttribute("aria-controls"));
          if (target) target.hidden = false;
        }
      });
    });
  }

  // ===== 10. 경력 연표 =====
  function initCareer() {
    var box = $("#careerList");
    if (!box) return;
    box.innerHTML = CAREER.map(function (c) {
      return (
        "<li>" +
        '<span class="career-yr">' + esc(c[0]) + "</span>" +
        '<span class="career-title">' + esc(c[1]) + "</span>" +
        '<span class="career-note">' + esc(c[2]) + "</span>" +
        "</li>"
      );
    }).join("");
  }

  // ===== 11. 배경 inert 잠금 & 포커스 복귀 =====
  var lastTrigger = null;
  function setBackgroundInert(on) {
    ["#hdr", "#main", ".foot"].forEach(function (sel) {
      var el = $(sel);
      if (!el) return;
      if (on) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });
  }

  // ===== 12. 프로젝트 도록 모달 =====
  var modalProjectIdx = -1;
  var projModal = $("#projModal");
  var projPanel = $("#projPanel");

  function renderProjectModal(idx) {
    var p = PROJECTS[idx];
    if (!p) return;
    modalProjectIdx = idx;
    var mIdx = $("#mIdx");
    var mHook = $("#mHook");
    var mTitle = $("#mTitle");
    var mMeta = $("#mMeta");
    var mSum = $("#mSummary");
    var mPts = $("#mPoints");
    var mGal = $("#mGallery");

    if (mIdx) mIdx.textContent = "(0" + (idx + 1) + " / 0" + PROJECTS.length + ")";
    if (mHook) mHook.textContent = p.hook;
    if (mTitle) mTitle.textContent = p.title;
    if (mMeta) {
      mMeta.innerHTML =
        "<div><dt>발주처</dt><dd>" + esc(p.client) + "</dd></div>" +
        "<div><dt>연도</dt><dd>" + esc(p.year + "." + p.month) + "</dd></div>" +
        "<div><dt>역할</dt><dd>" + esc(p.role) + "</dd></div>";
    }
    if (mSum) mSum.textContent = p.summary;
    if (mPts) {
      mPts.innerHTML = (p.points || []).map(function (pt) {
        return "<li>" + esc(pt) + "</li>";
      }).join("");
    }
    if (mGal) {
      mGal.innerHTML = (p.images || []).map(function (imName, i) {
        var useOpt = OPT_MAP[imName] ? imgOpt(imName) : imgFull(imName);
        var key = OPT_MAP[imName] || imName;
        return '<img src="' + esc(useOpt) + '"' + imgWH(key) + ' alt="' + esc(p.title) + " 기록 사진 " + (i + 1) + '" loading="' + (i === 0 ? "eager" : "lazy") + '" decoding="async">';
      }).join("");
    }
    var body = $("#mBody");
    if (body) body.scrollTop = 0;

    if (history && history.replaceState) {
      history.replaceState(null, "", "#p/" + p.id);
    }
  }

  function openProjectModal(id) {
    var idx = -1;
    for (var i = 0; i < PROJECTS.length; i++) {
      if (PROJECTS[i].id === id) { idx = i; break; }
    }
    if (idx === -1 || !projModal) return;
    closeCmdModal(true);
    lastTrigger = document.activeElement;
    renderProjectModal(idx);
    projModal.hidden = false;
    setBackgroundInert(true);
    document.body.style.overflow = "hidden";
    var closeBtn = $("#mClose");
    if (closeBtn) closeBtn.focus();
  }

  function closeProjectModal(skipRestore) {
    if (!projModal || projModal.hidden) return;
    projModal.hidden = true;
    setBackgroundInert(false);
    document.body.style.overflow = "";
    if (history && history.replaceState && location.hash.indexOf("#p/") === 0) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    if (!skipRestore && lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  function initProjectModal() {
    if (!projModal) return;
    var closeBtn = $("#mClose");
    var prevBtn = $("#mPrev");
    var nextBtn = $("#mNext");
    var shareBtn = $("#mShare");
    var inqBtn = $("#mInquire");

    if (closeBtn) closeBtn.addEventListener("click", function () { closeProjectModal(false); });
    $$("[data-close='proj']", projModal).forEach(function (el) {
      el.addEventListener("click", function () { closeProjectModal(false); });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () {
      renderProjectModal((modalProjectIdx - 1 + PROJECTS.length) % PROJECTS.length);
    });
    if (nextBtn) nextBtn.addEventListener("click", function () {
      renderProjectModal((modalProjectIdx + 1) % PROJECTS.length);
    });
    if (shareBtn) shareBtn.addEventListener("click", function () {
      var p = PROJECTS[modalProjectIdx];
      if (!p) return;
      var url = location.origin + location.pathname + "#p/" + p.id;
      copyText(url, "현장 링크를 복사했습니다.");
    });
    if (inqBtn) inqBtn.addEventListener("click", function () {
      var p = PROJECTS[modalProjectIdx];
      closeProjectModal(true);
      if (p) {
        var map = { festival: "축제·야외 행사", show: "공연·콘서트", ceremony: "기념식·공식행사", corp: "기업행사·준공식" };
        var typeVal = (p.what && map[p.what[0]]) || "축제·야외 행사";
        selectBriefType(typeVal);
        var memo = $("#bfMemo");
        if (memo) memo.value = p.title + " 사례와 유사한 행사 문의";
        updateBriefPreview();
      }
      var c = $("#contact");
      if (c) c.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth" });
      setTimeout(function () { var n = $("#bfName"); if (n) n.focus(); }, 350);
    });

    // 모바일 스와이프
    var touchX = 0;
    var touchY = 0;
    if (projPanel) {
      projPanel.addEventListener("touchstart", function (e) {
        if (!e.touches.length) return;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
      }, { passive: true });
      projPanel.addEventListener("touchend", function (e) {
        if (!e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - touchX;
        var dy = e.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) renderProjectModal((modalProjectIdx + 1) % PROJECTS.length);
          else renderProjectModal((modalProjectIdx - 1 + PROJECTS.length) % PROJECTS.length);
        }
      }, { passive: true });
    }

    // 키보드 제어 + 포커스 트랩
    document.addEventListener("keydown", function (e) {
      if (projModal.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeProjectModal(false); }
      else if (e.key === "ArrowLeft") { renderProjectModal((modalProjectIdx - 1 + PROJECTS.length) % PROJECTS.length); }
      else if (e.key === "ArrowRight") { renderProjectModal((modalProjectIdx + 1) % PROJECTS.length); }
      else if (e.key === "Tab") trapFocus(e, projPanel);
    });

    // 초기 해시 딥링크 처리 및 해시 변경 대응
    function syncHashModal() {
      if (location.hash.indexOf("#p/") === 0) {
        var id = decodeURIComponent(location.hash.slice(3));
        openProjectModal(id);
      } else if (!projModal.hidden) {
        closeProjectModal(true);
      }
    }
    window.addEventListener("hashchange", syncHashModal);
    syncHashModal();
  }

  function trapFocus(e, container) {
    var focusables = $$('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // ===== 13. ⌘K 퀵 파인더 모달 =====
  var cmdModal = $("#cmdModal");
  var cmdInput = $("#cmdInput");
  var cmdResults = $("#cmdResults");
  var cmdHint = $("#cmdHint");
  var cmdIndex = [];
  var cmdMatches = [];
  var cmdSel = 0;

  function buildCmdIndex() {
    cmdIndex = [];
    ALL_ITEMS.forEach(function (it) {
      cmdIndex.push({
        type: it.kind === "photo" ? "project" : "archive",
        id: it.id,
        title: it.title,
        sub: (it.year + (it.client ? " · " + it.client : "") + " · " + it.role),
        tag: it.kind === "photo" ? "화보" : it.tag,
        hay: (it.title + " " + it.client + " " + it.role + " " + it.year + " " + it.tag).toLowerCase().replace(/\s+/g, "")
      });
    });
    SERVICES.forEach(function (s) {
      cmdIndex.push({
        type: "section",
        target: "#services",
        title: s.title,
        sub: s.tag,
        tag: "영역",
        hay: (s.title + " " + s.tag + " " + s.desc).toLowerCase().replace(/\s+/g, "")
      });
    });
    PROCESS_STEPS.forEach(function (st) {
      cmdIndex.push({
        type: "section",
        target: "#process",
        title: st.num + ". " + st.title,
        sub: st.outputs.join(" · "),
        tag: "순서",
        hay: (st.title + " " + st.en + " " + st.desc + " " + st.outputs.join(" ")).toLowerCase().replace(/\s+/g, "")
      });
    });
    FAQS.forEach(function (f) {
      cmdIndex.push({
        type: "section",
        target: "#faq",
        title: f.q,
        sub: f.a.slice(0, 48) + "...",
        tag: "문답",
        hay: (f.q + " " + f.a).toLowerCase().replace(/\s+/g, "")
      });
    });
    cmdIndex.push({
      type: "section",
      target: "#contact",
      title: "행사 문의 요청서 작성하기",
      sub: "항목 선택으로 30초 브리프 시트 완성",
      tag: "이동",
      hay: "문의요청서연락이메일브리프견적"
    });
    cmdIndex.push({
      type: "print",
      title: "포트폴리오 인쇄 · PDF 저장",
      sub: "현재 페이지를 A4 형식으로 인쇄합니다",
      tag: "실행",
      hay: "인쇄pdf다운로드포트폴리오저장"
    });
  }

  function renderCmdResults(q) {
    if (!cmdResults) return;
    var norm = (q || "").toLowerCase().replace(/\s+/g, "");
    cmdMatches = norm
      ? cmdIndex.filter(function (it) { return it.hay.indexOf(norm) !== -1; })
      : cmdIndex.slice(0, 12);
    cmdSel = 0;

    if (cmdHint) {
      cmdHint.textContent = norm
        ? '"' + q + '" 검색 결과 ' + cmdMatches.length + "건"
        : "추천 항목 · 전체 " + cmdIndex.length + "개 항목 검색 가능";
    }
    if (!cmdMatches.length) {
      cmdResults.innerHTML = '<li class="cmd__empty">일치하는 결과가 없습니다. 다른 키워드(예: 피아노, 포항, 2025)를 입력해 보세요.</li>';
      return;
    }
    cmdResults.innerHTML = cmdMatches.slice(0, 20).map(function (it, i) {
      return (
        '<li role="option" aria-selected="' + (i === 0 ? "true" : "false") + '">' +
        '<button class="cmd__item' + (i === 0 ? " is-sel" : "") + '" type="button" data-ci="' + i + '">' +
        '<span><span class="cmd__item-title">' + esc(it.title) + '</span><span class="cmd__item-sub">' + esc(it.sub) + "</span></span>" +
        '<span class="cmd__item-tag">' + esc(it.tag) + "</span>" +
        "</button></li>"
      );
    }).join("");
    $$(".cmd__item", cmdResults).forEach(function (btn) {
      btn.addEventListener("click", function () {
        executeCmd(Number(btn.getAttribute("data-ci")));
      });
    });
  }

  function highlightCmd(idx) {
    var btns = $$(".cmd__item", cmdResults);
    if (!btns.length) return;
    cmdSel = (idx + btns.length) % btns.length;
    btns.forEach(function (b, k) {
      b.classList.toggle("is-sel", k === cmdSel);
      b.parentElement.setAttribute("aria-selected", k === cmdSel ? "true" : "false");
    });
    btns[cmdSel].scrollIntoView({ block: "nearest" });
  }

  function executeCmd(idx) {
    var it = cmdMatches[idx];
    if (!it) return;
    closeCmdModal(true);
    if (it.type === "project") {
      openProjectModal(it.id);
    } else if (it.type === "archive") {
      setWorkView("index");
      var w = $("#work");
      if (w) w.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth" });
    } else if (it.type === "print") {
      window.print();
    } else if (it.target) {
      var target = $(it.target);
      if (target) target.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth" });
    }
  }

  function openCmdModal() {
    if (!cmdModal) return;
    closeProjectModal(true);
    lastTrigger = document.activeElement;
    cmdModal.hidden = false;
    setBackgroundInert(true);
    document.body.style.overflow = "hidden";
    if (cmdInput) {
      cmdInput.value = "";
      renderCmdResults("");
      cmdInput.focus();
    }
  }

  function closeCmdModal(skipRestore) {
    if (!cmdModal || cmdModal.hidden) return;
    cmdModal.hidden = true;
    setBackgroundInert(false);
    document.body.style.overflow = "";
    if (!skipRestore && lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  function initCmd() {
    buildCmdIndex();
    var openBtn = $("#openCmd");
    var closeBtn = $("#cmdClose");
    if (openBtn) openBtn.addEventListener("click", openCmdModal);
    if (closeBtn) closeBtn.addEventListener("click", function () { closeCmdModal(false); });
    if (cmdModal) {
      $$("[data-close='cmd']", cmdModal).forEach(function (el) {
        el.addEventListener("click", function () { closeCmdModal(false); });
      });
    }
    if (cmdInput) {
      cmdInput.addEventListener("input", function () { renderCmdResults(cmdInput.value); });
    }
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdModal && cmdModal.hidden) openCmdModal();
        else closeCmdModal(false);
        return;
      }
      if (!cmdModal || cmdModal.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeCmdModal(false); }
      else if (e.key === "ArrowDown") { e.preventDefault(); highlightCmd(cmdSel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlightCmd(cmdSel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); executeCmd(cmdSel); }
      else if (e.key === "Tab") trapFocus(e, $(".cmd__panel", cmdModal));
    });
  }

  // ===== 14. 실시간 행사 브리프 빌더 & 문의 =====
  var selectedType = "축제·야외 행사";
  var selectedScopes = ["기획·제안서"];

  function selectBriefType(val) {
    selectedType = val;
    $$("#typeChips .chip").forEach(function (c) {
      var on = c.getAttribute("data-val") === val;
      c.classList.toggle("is-on", on);
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function buildBriefText() {
    var name = ($("#bfName") && $("#bfName").value.trim()) || "(미입력)";
    var contact = ($("#bfContact") && $("#bfContact").value.trim()) || "(미입력)";
    var when = ($("#bfWhen") && $("#bfWhen").value.trim()) || "(미정)";
    var memo = ($("#bfMemo") && $("#bfMemo").value.trim()) || "(아직 한 줄 메모 없음)";
    var scope = selectedScopes.length ? selectedScopes.join(", ") : "(협의 필요)";
    return (
      "[Creative ON 행사 문의 요청서]\n" +
      "------------------------\n" +
      "· 행사 성격 : " + selectedType + "\n" +
      "· 필요 범위 : " + scope + "\n" +
      "· 성함·소속 : " + name + "\n" +
      "· 회신 연락처 : " + contact + "\n" +
      "· 예상 시기·지역 : " + when + "\n" +
      "· 메모 :\n" + memo + "\n" +
      "------------------------\n" +
      "수신 : " + (SITE.email || "creativeoncompany@gmail.com")
    );
  }

  function updateBriefPreview() {
    var pre = $("#briefPreview");
    if (pre) pre.textContent = buildBriefText();
  }

  function initBrief() {
    $$("#typeChips .chip").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.classList.contains("is-on") ? "true" : "false");
      btn.addEventListener("click", function () {
        selectBriefType(btn.getAttribute("data-val"));
        updateBriefPreview();
      });
    });

    $$("#scopeChips .chip").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.classList.contains("is-on") ? "true" : "false");
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-val");
        var idx = selectedScopes.indexOf(val);
        if (idx === -1) selectedScopes.push(val);
        else if (selectedScopes.length > 1) selectedScopes.splice(idx, 1);
        var on = selectedScopes.indexOf(val) !== -1;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        updateBriefPreview();
      });
    });

    ["#bfName", "#bfContact", "#bfWhen", "#bfMemo"].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener("input", updateBriefPreview);
    });

    var form = $("#briefForm");
    var status = $("#bfStatus");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var nameEl = $("#bfName");
        var contactEl = $("#bfContact");
        var name = nameEl ? nameEl.value.trim() : "";
        var contact = contactEl ? contactEl.value.trim() : "";
        if (!name || !contact) {
          if (status) status.textContent = "성함·소속과 연락처(또는 이메일)를 입력해 주세요.";
          if (!name && nameEl) nameEl.focus();
          else if (contactEl) contactEl.focus();
          return;
        }
        var body = buildBriefText();
        if (SITE.form_endpoint) {
          if (status) status.textContent = "요청서를 전송하는 중입니다...";
          fetch(SITE.form_endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({
              name: name,
              contact: contact,
              type: selectedType,
              scope: selectedScopes.join(", "),
              when: ($("#bfWhen") && $("#bfWhen").value.trim()) || "",
              memo: ($("#bfMemo") && $("#bfMemo").value.trim()) || "",
              brief: body
            })
          }).then(function (r) {
            if (!r.ok) throw new Error("fail");
            if (status) status.textContent = "접수되었습니다. 영업일 하루 안에 회신하겠습니다.";
            form.reset();
            updateBriefPreview();
          }).catch(function () {
            if (status) status.textContent = "전송에 실패했습니다. 오른쪽 요청서 내용을 복사해 이메일로 보내 주세요.";
          });
        } else {
          var subject = "[행사 문의] " + selectedType + " · " + name;
          var mailto = "mailto:" + (SITE.email || "creativeoncompany@gmail.com") +
            "?subject=" + encodeURIComponent(subject) +
            "&body=" + encodeURIComponent(body);
          if (status) status.textContent = "이메일 앱을 엽니다. 앱이 열리지 않으면 오른쪽 복사 버튼을 눌러 주세요.";
          window.location.href = mailto;
        }
      });
    }

    var copyBriefBtn = $("#briefCopy");
    if (copyBriefBtn) {
      copyBriefBtn.addEventListener("click", function () {
        copyText(buildBriefText(), "요청서 내용을 복사했습니다.");
      });
    }
    var printBtn = $("#printBtn");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        window.print();
      });
    }
    var copyEmailBtn = $("#copyEmail");
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", function () {
        copyText(SITE.email || "creativeoncompany@gmail.com", "이메일 주소를 복사했습니다.");
      });
    }

    updateBriefPreview();
  }

  // ===== 15. 단일 rAF 스크롤 엔진 & 리빌 안전장치 =====
  function initScrollEngine() {
    var progressBar = $("#progressBar");
    var stageFrame = $("#stageFrame");
    var manifestoEl = $("#manifesto");
    var revealEls = $$(".reveal");
    var ticking = false;

    if (reduceMQ.matches) {
      revealEls.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -4% 0px", threshold: 0.01 });
      revealEls.forEach(function (el) { io.observe(el); });
    }

    function frame() {
      ticking = false;
      // READ
      var sy = window.scrollY || window.pageYOffset || 0;
      var vh = window.innerHeight || 800;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      var pct = Math.min(1, Math.max(0, sy / maxScroll));

      var stageScale = 1;
      if (stageFrame && desktopMQ.matches) {
        var sr = Math.min(1, Math.max(0, sy / 420));
        stageScale = 0.965 + 0.035 * sr;
      }

      var litCount = 0;
      if (manifestoEl && manifestoWords.length) {
        var mr = manifestoEl.getBoundingClientRect();
        var mp = Math.min(1, Math.max(0, (vh * 0.85 - mr.top) / Math.max(120, mr.height + vh * 0.35)));
        litCount = Math.round(mp * manifestoWords.length);
      }

      var activeProc = procIdx;
      if (procStepEls.length) {
        for (var i = 0; i < procStepEls.length; i++) {
          var r = procStepEls[i].getBoundingClientRect();
          if (r.top <= vh * 0.48) activeProc = i;
        }
      }

      var toReveal = [];
      for (var j = 0; j < revealEls.length; j++) {
        var el = revealEls[j];
        if (!el.classList.contains("is-in")) {
          var er = el.getBoundingClientRect();
          if (er.top < vh * 1.05) toReveal.push(el);
        }
      }

      // WRITE
      if (progressBar) progressBar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
      if (stageFrame) {
        stageFrame.style.transform = desktopMQ.matches ? "scale(" + stageScale.toFixed(4) + ")" : "";
      }
      if (manifestoWords.length) {
        for (var k = 0; k < manifestoWords.length; k++) {
          manifestoWords[k].classList.toggle("is-lit", k < litCount);
        }
      }
      if (activeProc !== procIdx) setProcessStep(activeProc);
      for (var m = 0; m < toReveal.length; m++) toReveal[m].classList.add("is-in");
    }

    function requestFrame() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    }

    window.addEventListener("scroll", requestFrame, { passive: true });
    window.addEventListener("resize", requestFrame, { passive: true });
    // 초기 안전 실행
    requestFrame();
  }

  // ===== 초기화 =====
  function boot() {
    activateFonts();
    initTheme();
    initMobileMenu();
    initHero();
    initClients();
    initManifesto();
    initServices();
    initWork();
    initProcess();
    initFaq();
    initCareer();
    initBrief();
    initProjectModal();
    initCmd();
    initScrollEngine();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
