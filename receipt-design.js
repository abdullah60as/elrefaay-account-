/* تصميم الإيصال — ملف مشترك لرسم الإيصال: بتستخدمه شاشة الحسابات في الطباعة وشاشة التصميم.
   الإيصال بيترسم هنا مرة واحدة على canvas بعرض 576 نقطة (72 مم من ورق 80 مم)،
   ونفس الـcanvas هو اللي بيتحول لبايتات الطابعة. عشان كده اللي بيتشاف في المعاينة
   هو بالظبط اللي بيطلع على الورق — مفيش نسختين من الشكل. */
(function (G) {
  const KEY = 'refaay-receipt-design-v1';
  const NAMES = {simple: 'بسيط', classic: 'كلاسيك', compact: 'مضغوط'};

  const BLOCKS = [
    ['logo', 'الشعار'],
    ['name', 'اسم المطعم'],
    ['invoice', 'رقم الفاتورة'],
    ['customer', 'اسم العميل ورقمه والعنوان'],
    ['date', 'التاريخ والوقت'],
    ['cashier', 'اسم الكاشير'],
    ['thanks', 'سطر الشكر'],
    ['credit', 'سطر «تم تصميم البرنامج»']
  ];
  const FONTS = [
    ['head', 'خط العنوان', 28, 64],
    ['items', 'خط الأصناف', 18, 36],
    ['total', 'خط الإجمالي', 30, 66],
    ['small', 'خط التفاصيل', 13, 28],
    ['foot', 'خط الفوتر', 13, 30]
  ];

  /* كل شكل جاهز بيغيّر الإطار والمسافات والخطوط — عشان التلاتة يبانوا مختلفين على الورق */
  const PRESETS = {
    classic: {
      frame: 'bars', margin: 40, gap: 1,
      logo: {show: 1, size: 34, pos: 'bottom'},
      f: {head: 46, items: 27, total: 50, small: 20, foot: 21},
      b: {logo: 1, name: 1, invoice: 1, customer: 1, date: 1, cashier: 1, thanks: 1, credit: 1}
    },
    simple: {
      frame: 'rules', margin: 46, gap: 1.15,
      logo: {show: 1, size: 54, pos: 'top'},
      f: {head: 38, items: 30, total: 46, small: 21, foot: 23},
      b: {logo: 1, name: 1, invoice: 1, customer: 1, date: 1, cashier: 1, thanks: 1, credit: 1}
    },
    compact: {
      frame: 'tight', margin: 28, gap: 0.6,
      logo: {show: 0, size: 26, pos: 'top'},
      f: {head: 30, items: 22, total: 36, small: 16, foot: 16},
      b: {logo: 0, name: 1, invoice: 1, customer: 1, date: 1, cashier: 1, thanks: 1, credit: 1}
    }
  };

  const n0 = v => Number(v || 0).toLocaleString('en-US', {maximumFractionDigits: 2});
  const money = v => (v < 0 ? '\u2066-' + n0(Math.abs(v)) + '\u2069 ج' : n0(v) + ' ج');
  const wn = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  function normalize(raw) {
    const r = raw || {};
    const base = PRESETS[r.preset] || PRESETS.classic;
    const num = (v, d, mn, mx) => { const n = +v; return isFinite(n) && n !== 0 ? Math.min(mx, Math.max(mn, n)) : d; };
    const rl = r.logo || {}, rt = r.ticket || {};
    const out = {
      preset: PRESETS[r.preset] ? r.preset : 'classic',
      frame: ['bars', 'rules', 'tight'].indexOf(r.frame) >= 0 ? r.frame : base.frame,
      margin: Math.round(num(r.margin, base.margin, 18, 64)),
      gap: Math.round(num(r.gap, base.gap, 0.5, 1.8) * 100) / 100,
      logoImg: String(r.logoImg || ''),
      logo: {
        show: ('show' in rl) ? !!rl.show : !!base.logo.show,
        size: Math.round(num(rl.size, base.logo.size, 12, 110)),
        pos: rl.pos === 'top' ? 'top' : (rl.pos === 'bottom' ? 'bottom' : base.logo.pos)
      },
      f: {}, b: {},
      ticket: {font: Math.round(num(rt.font, 100, 70, 140)), logo: Math.round(num(rt.logo, 100, 40, 160))},
      at: String(r.at || '')
    };
    FONTS.forEach(f => { out.f[f[0]] = Math.round(num((r.f || {})[f[0]], base.f[f[0]], f[2], f[3])); });
    BLOCKS.forEach(b => {
      const k = b[0];
      out.b[k] = (r.b && typeof r.b === 'object' && (k in r.b)) ? !!r.b[k] : !!base.b[k];
    });
    return out;
  }

  function load() {
    try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return normalize(null); }
  }
  function save(d) {
    const out = normalize(Object.assign({}, d, {at: new Date().toISOString()}));
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) {}
    return out;
  }
  function preset(name, keep) {
    const p = PRESETS[name] ? name : 'classic';
    const d = normalize(Object.assign({preset: p}, PRESETS[p]));
    if (keep && keep.logoImg) d.logoImg = String(keep.logoImg);
    return d;
  }
  function ticketScale(d) {
    const D = normalize(d);
    return {kf: D.ticket.font / 100, kl: D.ticket.logo / 100};
  }
  function ticketCss(css, kf) {
    const k = Math.max(0.7, Math.min(1.4, (+kf || 1)));
    if (Math.abs(k - 1) < 0.001) return css;
    return String(css)
      .replace(/font:\s*(\d+)\s+([\d.]+)pt/g, (m, w, v) => 'font:' + w + ' ' + (Math.round(+v * k * 10) / 10) + 'pt')
      .replace(/font-size:\s*([\d.]+)pt/g, (m, v) => 'font-size:' + (Math.round(+v * k * 10) / 10) + 'pt');
  }

  /* شعار أسود على أبيض للطابعة الحرارية: من غير تنقيط خالص.
     التنقيط القديم (Bayer) كان بيخلّي المناطق الغامقة شطرنج رمادي، وعلى الورق
     طلعت مخضرة ومشغولة. دلوقتي: عتبة واحدة (أبيض/أسود صريح) + سدّ النقط البيضا
     اللي جوه المناطق السودة، ولو الشعار خلفيته غامقة بيتقلب عشان مايطلعش مربع أسود. */
  function monoLogo(img, maxH, maxW) {
    if (!img || !img.width) return null;
    let lh = maxH, lw = Math.round(img.width * lh / img.height);
    if (lw > maxW) { lw = maxW; lh = Math.max(1, Math.round(img.height * lw / img.width)); }
    const lc = document.createElement('canvas');
    lc.width = Math.max(1, lw); lc.height = Math.max(1, lh);
    const lx = lc.getContext('2d');
    lx.fillStyle = '#fff'; lx.fillRect(0, 0, lc.width, lc.height);
    lx.drawImage(img, 0, 0, lc.width, lc.height);
    const idata = lx.getImageData(0, 0, lc.width, lc.height), d = idata.data;
    const bw = lc.width, bh = lc.height, n = bw * bh;
    const lum = new Float32Array(n);
    let dark = 0;
    for (let i = 0, px = 0; px < n; i += 4, px++) {
      const al = d[i + 3] / 255;
      const v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * al + 255 * (1 - al);
      lum[px] = v;
      if (v < 140) dark++;
    }
    const invert = (dark / n) > 0.55;
    const bits = new Uint8Array(n);
    for (let px = 0; px < n; px++) bits[px] = ((invert ? 255 - lum[px] : lum[px]) < 150) ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {
      const cp = bits.slice();
      for (let yy = 1; yy < bh - 1; yy++) {
        for (let xx = 1; xx < bw - 1; xx++) {
          const p2 = yy * bw + xx;
          if (cp[p2]) continue;
          const c4 = cp[p2 - 1] + cp[p2 + 1] + cp[p2 - bw] + cp[p2 + bw];
          const c8 = c4 + cp[p2 - bw - 1] + cp[p2 - bw + 1] + cp[p2 + bw - 1] + cp[p2 + bw + 1];
          if (c4 >= 3 || c8 >= 6) bits[p2] = 1;
        }
      }
    }
    for (let px = 0; px < n; px++) {
      const v = bits[px] ? 0 : 255, i = px * 4;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    lx.putImageData(idata, 0, 0);
    return lc;
  }

  const TYPES = {takeaway: 'تيك أواي', delivery: 'توصيل', dine: 'صالة', pickup: 'تيك أواي', dinein: 'صالة'};

  /* o: الأوردر · D: التصميم · ctx: {rest, cashier, logo, typeLabel} */
  async function canvas(o, D, ctx) {
    D = normalize(D);
    ctx = ctx || {};
    const rest = ctx.rest || {};
    try { await Promise.all([document.fonts.load('800 30px Cairo'), document.fonts.load('700 30px Cairo'), document.fonts.load('500 24px Cairo')]); } catch (e) {}
    const src = String(D.logoImg || ctx.logo || rest.logo || '').trim();
    const logo = src ? await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; }) : null;

    const W = 576, P = D.margin, R = W - P, CW = W - 2 * P;
    const GP = k => Math.max(0, Math.round(k * D.gap));
    const F = D.f, B = D.b, fr = D.frame;
    const H0 = Math.round(F.head);
    const c = document.createElement('canvas'); c.width = W; c.height = 4200;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height);
    x.direction = 'rtl'; x.textBaseline = 'alphabetic';
    let y = GP(8);

    const T = (t, px, yy, font, al, col) => { x.font = font; x.textAlign = al; x.fillStyle = col || '#000'; x.fillText(String(t), px, yy); };
    const rr = (X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (fill) { x.fillStyle = '#000'; x.fill(); } else { x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); } };
    const rule = (yy, wgt, inset) => { x.fillStyle = '#000'; x.fillRect(P + (inset || 0), yy, CW - 2 * (inset || 0), wgt || 2); };
    const wrapW = (t, max, font) => {
      x.font = font; const out = []; let cur = '';
      String(t == null ? '' : t).split(/\s+/).filter(Boolean).forEach(wd => {
        const s2 = cur ? cur + ' ' + wd : wd;
        if (x.measureText(s2).width > max && cur) { out.push(cur); cur = wd; } else cur = s2;
      });
      if (cur) out.push(cur); return out.length ? out : [''];
    };
    const fitPx = (t, max, font, start, min) => {
      let px = start; x.font = font(px);
      while (px > min && x.measureText(String(t)).width > max) { px -= 1; x.font = font(px); }
      return px;
    };

    const typTxt = TYPES[o.type] || (ctx.typeLabel ? ctx.typeLabel(o.type) : 'فاتورة');
    const noTxt = wn(n0(o.no));
    const cashier = String(ctx.cashier || o.by || '').trim() || 'غير مسجل';
    const dt = new Date(o.t || Date.now());
    const dtxt = '\u2066' + new Intl.DateTimeFormat('en-GB', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Africa/Cairo'}).format(dt) +
      '  ' + new Intl.DateTimeFormat('en-US', {hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo'}).format(dt) + '\u2069';
    const items = Array.isArray(o.items) ? o.items : [];

    /* الشعار فوق بس وبيصغر: كان بينزل في الفوتر ويطلع مربع أسود وياكل ورق */
    const lgSz = Math.min(46, Math.max(16, Math.round(D.logo.size * 0.7)));
    const lgTop = logo && B.logo ? monoLogo(logo, lgSz, Math.min(CW, 240)) : null;
    const lgBot = null;
    if (lgTop) { x.drawImage(lgTop, Math.round((W - lgTop.width) / 2), y); y += lgTop.height + GP(4); }

    /* 1) نوع الأوردر */
    if (fr === 'tight') {
      const hh = Math.round(H0 * 1.5);
      rule(y + hh, 3);
      T(typTxt, R - 4, y + Math.round(hh * 0.72), '800 ' + H0 + 'px Cairo', 'right');
      if (B.invoice) T('#' + noTxt, P + 4, y + Math.round(hh * 0.72), '800 ' + Math.round(H0 * 1.1) + 'px Cairo', 'left');
      y += hh + GP(10);
    } else if (fr === 'rules') {
      const hh = Math.round(H0 * 1.5);
      T(typTxt, W / 2, y + Math.round(hh * 0.78), '800 ' + H0 + 'px Cairo', 'center');
      rule(y + hh, 3);
      y += hh + GP(10);
    } else {
      const hh = Math.round(H0 * 1.55);
      x.fillStyle = '#000'; x.fillRect(P, y, CW, hh);
      const tp = fitPx(typTxt, CW - 24, px => '800 ' + px + 'px Cairo', H0, 24);
      T(typTxt, W / 2, y + Math.round(hh * 0.7), '800 ' + tp + 'px Cairo', 'center', '#fff');
      y += hh + GP(7);
    }

    /* 2) رقم الفاتورة */
    if (B.invoice && fr !== 'tight') {
      if (fr === 'bars') {
        const bh = Math.round(H0 * 1.9);
        rr(P, y, CW, bh, 14);
        T('رقم الفاتورة', W / 2, y + Math.round(H0 * 0.57), '600 ' + Math.round(H0 * 0.43) + 'px Cairo', 'center', '#000');
        T(noTxt, W / 2, y + Math.round(H0 * 1.91), '800 ' + Math.round(H0 * 1.26) + 'px Cairo', 'center');
        y += bh + GP(8);
      } else {
        const npx = Math.round(H0 * 1.3);
        T('رقم الفاتورة', W / 2, y + Math.round(F.small * 1.2), '600 ' + Math.round(F.small * 0.95) + 'px Cairo', 'center', '#000');
        T(noTxt, W / 2, y + Math.round(F.small * 1.2) + Math.round(npx * 1.05), '800 ' + npx + 'px Cairo', 'center');
        y += Math.round(F.small * 1.2) + Math.round(npx * 1.05) + GP(6);
        rule(y, 2); y += GP(10);
      }
    }

    /* 3) العميل والطيار */
    if (B.customer && (o.cust || o.rider)) {
      const cr = [];
      if (o.cust && o.cust.n) cr.push(['العميل', o.cust.n]);
      if (o.cust && o.cust.p) cr.push(['هاتف', o.cust.p]);
      if (o.cust && o.cust.a) cr.push(['العنوان', o.cust.a]);
      if (o.rider) cr.push(['الطيار', o.rider]);
      const fs = Math.round(F.small), kl = '500 ' + Math.round(fs * 0.95) + 'px Cairo', vl = '600 ' + Math.round(fs * 1.1) + 'px Cairo';
      const rowsC = cr.map(r => ({k: r[0], lines: wrapW(r[1], CW - fs * 4.6, vl)}));
      const hgtC = rowsC.reduce((a, r) => a + (r.lines.length === 1 ? Math.round(fs * 1.6) : Math.round(fs * 1.4) + r.lines.length * Math.round(fs * 1.5)), 0) + Math.round(fs * 0.7);
      if (fr === 'tight') {
        rowsC.forEach(r => {
          T(r.k, R - 4, y + Math.round(fs * 1.15), kl, 'right', '#000');
          T(r.lines[0], P + 4, y + Math.round(fs * 1.15), vl, 'left');
          y += Math.round(fs * 1.5);
        });
        y += GP(8);
      } else {
        rr(P, y, CW, hgtC, 14); y += Math.round(fs * 0.35);
        rowsC.forEach(r => {
          if (r.lines.length === 1) {
            T(r.k, R - 12, y + Math.round(fs * 1.2), kl, 'right', '#000');
            T(r.lines[0], P + 12, y + Math.round(fs * 1.2), vl, 'left');
            y += Math.round(fs * 1.6);
          } else {
            T(r.k, R - 12, y + Math.round(fs * 1.2), kl, 'right', '#000');
            y += Math.round(fs * 1.4);
            r.lines.forEach(ln => { T(ln, R - 12, y + Math.round(fs * 1.1), vl, 'right'); y += Math.round(fs * 1.5); });
          }
        });
        y += Math.round(fs * 0.35) + GP(8);
      }
    }

    /* 4) جدول الأصناف */
    const fsI = Math.round(F.items), fsH = Math.max(12, Math.round(F.small * 0.95)), qw = Math.round(CW * 0.26);
    T('عدد', R - 4, y + Math.round(fsH * 1.3), '700 ' + fsH + 'px Cairo', 'right');
    T('صنف', W / 2, y + Math.round(fsH * 1.3), '700 ' + fsH + 'px Cairo', 'center');
    T('سعر', P + 4, y + Math.round(fsH * 1.3), '700 ' + fsH + 'px Cairo', 'left');
    y += Math.round(fsH * 1.65);
    rule(y, 3, 8); y += GP(5);
    items.forEach(it => {
      const ls = wrapW(it.n, CW - qw - Math.round(fsI * 2.4), '700 ' + fsI + 'px Cairo');
      const lh = Math.round(fsI * 1.33);
      const rowH = Math.max(Math.round(fsI * 1.66), ls.length * lh + Math.round(fsI * 0.45));
      T(wn(n0(it.q)), R - 4, y + Math.round(fsI * 1.26), '800 ' + Math.round(fsI * 1.11) + 'px Cairo', 'right');
      T(wn(n0(it.q * it.p)), P + 4, y + Math.round(fsI * 1.26), '500 ' + Math.round(fsI * 0.74) + 'px Cairo', 'left', '#000');
      ls.forEach((ln, k) => T(ln, W / 2, y + Math.round(fsI * 1.26) + k * lh, '700 ' + fsI + 'px Cairo', 'center'));
      y += rowH;
      /* الخط الرفيع (1px) بين الأصناف اتشال — كان بيتقصف ويوسّخ الورق */
    });
    y += GP(8);

    /* 5) الإجمالي */
    const fsT = Math.round(F.total);
    if (fr === 'bars') {
      const bh = Math.round(fsT * 1.74);
      rr(P, y, CW, bh, 14, true);
      T('الإجمالي', W / 2, y + Math.round(bh * 0.31), '600 ' + Math.round(fsT * 0.44) + 'px Cairo', 'center', '#fff');
      T(wn(money(o.total)), W / 2, y + Math.round(bh * 0.85), '800 ' + fsT + 'px Cairo', 'center', '#fff');
      y += bh + GP(10);
    } else {
      rule(y, 3); y += GP(6);
      T('الإجمالي', R - 4, y + Math.round(fsT * 1.08), '700 ' + Math.round(fsT * 0.44) + 'px Cairo', 'right');
      T(wn(money(o.total)), P + 4, y + Math.round(fsT * 1.08), '800 ' + fsT + 'px Cairo', 'left');
      y += Math.round(fsT * 1.3) + GP(6);
      rule(y, 3); y += GP(8);
    }

    /* 6) الدفع */
    const payF = Math.round(F.small * 1.15);
    const payTxt = o.paid || (o.ps || 'paid') === 'paid' ? (o.pay === 'cash' ? 'الدفع: نقدي' : 'الدفع: فيزا')
      : (o.type === 'dine' ? 'الدفع: مستحق' : 'الدفع: مستحق عند الاستلام');
    T(payTxt, W / 2, y + Math.round(payF * 1.13), '700 ' + payF + 'px Cairo', 'center');
    y += Math.round(payF * 1.45) + GP(2);

    /* 7) التاريخ والكاشير */
    const fsS = Math.round(F.small * 0.95), det = [];
    if (B.date) det.push(['التاريخ', dtxt]);
    if (B.cashier) det.push(['الكاشير', cashier]);
    det.forEach(r => {
      T(r[0], R - 6, y + Math.round(fsS * 1.15), '600 ' + fsS + 'px Cairo', 'right', '#000');
      T(r[1], P + 6, y + Math.round(fsS * 1.15), '500 ' + fsS + 'px Cairo', 'left', '#000');
      y += Math.round(fsS * 1.42);
    });
    y += GP(6);

    /* 8) الفوتر: حقوقي + التليفون + العنوان بس.
       الشعار اتشال من تحت (كان بيطلع مربع أسود والخط مش باين)، والمسافات اتقلّت
       والخط اتكبّر — الفوتر القديم كان بياكل ورق على الفاضي. */
    const fsF = Math.round(F.foot * 1.18);
    if (B.credit || rest.phone || rest.addr) {
      rule(y, 2, 10); y += GP(7);
      /* اسم المطعم في جنب التليفون على نفس السطر — بياخد الفراغ اللي كان فاضي،
         ومش بيزوّد سطر ولا ورق. لو الاتنين مش داخلين، الخط بيصغر خطوة مش بيتعمل سطر جديد. */
      const nameTxt = String(rest.name || '').trim();
      const phoneTxt = rest.phone ? ('ت: ' + rest.phone) : '';
      if (nameTxt || phoneTxt) {
        const baseY = y + Math.round(fsF * 0.95);
        if (nameTxt && phoneTxt) {
          const maxName = Math.round(CW * 0.52), maxPhone = CW - maxName - 14;
          const np = fitPx(nameTxt, maxName, px => '700 ' + px + 'px Cairo', Math.round(fsF * 0.95), 10);
          const pp = fitPx(phoneTxt, maxPhone, px => '700 ' + px + 'px Cairo', Math.round(fsF * 0.9), 10);
          T(nameTxt, R - 6, baseY, '700 ' + np + 'px Cairo', 'right');
          T(phoneTxt, P + 6, baseY, '700 ' + pp + 'px Cairo', 'left');
        } else {
          T(nameTxt || phoneTxt, W / 2, baseY, '700 ' + Math.round(fsF * 0.95) + 'px Cairo', 'center');
        }
        y += Math.round(fsF * 1.05);
      }
      if (rest.addr) wrapW(rest.addr, CW - 20, '600 ' + Math.round(fsF * 0.88) + 'px Cairo').forEach(ln => {
        T(ln, W / 2, y + Math.round(fsF * 0.85), '600 ' + Math.round(fsF * 0.88) + 'px Cairo', 'center');
        y += Math.round(fsF * 1.0);
      });
      if (B.credit) {
        const cred = 'تم تصميم البرنامج بواسطة عبدالله أشرف · \u206601066305338\u2069';
        const cp = fitPx(cred, CW - 10, px => '600 ' + px + 'px Cairo', Math.round(fsF * 0.82), 11);
        T(cred, W / 2, y + Math.round(fsF * 0.9), '600 ' + cp + 'px Cairo', 'center');
        y += Math.round(fsF * 1.2);
      }
    }

    const H = Math.max(120, Math.round(y + GP(10)));
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const ox = out.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, W, H);
    ox.drawImage(c, 0, 0);
    return out;
  }

  function sample() {
    return {
      no: 128, t: Date.now(), type: 'delivery', pay: 'cash', ps: 'due', by: 'أحمد',
      cust: {n: 'محمد سيد', p: '01012345678', a: '٦ شارع الهرم، الجيزة'},
      items: [{n: 'مشويات مشكل', q: 2, p: 120}, {n: 'كفتة', q: 1, p: 85}, {n: 'سلطة بلدي', q: 1, p: 20}],
      total: 345
    };
  }

  G.RD = {
    KEY, NAMES, PRESETS, BLOCKS, FONTS, normalize, load, save, preset,
    canvas, sample, ticketScale, ticketCss, monoLogo, n0, money
  };
})(window);
