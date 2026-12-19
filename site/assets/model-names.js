/* Clean phone model names for the Phone models card (D028).
   Turns shorthand and typos into one name per model, e.g. "ip 13 pm", "ip13pm" and
   "iPhone 13 Pro Max" all become "iPhone 13 Pro Max". Saved tickets are never changed:
   this only decides how the card groups and labels them.
   Owner's rules (2026-12-18): a bare number or letters ("11", "xr", "se") is an iPhone;
   "m" after an iPhone number means mini; an entry naming two or more devices goes to
   "Multiple devices"; consoles, laptops and watches keep their own names; only
   unreadable entries go to "Unknown". */
(function(root){
  'use strict';
  var UNKNOWN = 'Unknown', MULTI = 'Multiple devices', SALES = 'Sales & accessories';
  var JUNK = ['dont know', 'forget the name', 'jani nah', 'janina', 'mone nai', 'non', 'none', 'unknow', 'unkown', 'unknown', 'un',
    'sehak', 'nchok', 'amir', 'ii', 'ukl', 'wb', 'game', 'plus', 'new phon', 'phon', 'ap3', 'up', 'battery'];

  function ordinal(n){ n = +n; var s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'; return n + s; }
  function title(s){ return s.replace(/\b[a-z]/g, function(c){ return c.toUpperCase(); }); }

  function clean(raw){
    return String(raw == null ? '' : raw).toLowerCase()
      .replace(/\((\d{4})\)/g, ' $1 ')                 // keep a year written in brackets
      .replace(/\([^)]*\)?/g, ' ')                     // drop other notes in brackets
      .replace(/["“”\[\]*]/g, ' ')
      .replace(/!(?=\d)/g, '1')                        // "samsung !3"
      .replace(/\b(ip|sam)\s*[,\[]\s*/g, '$1 ')        // "ip, 11", "sam, s21 ultra"
      .replace(/(\d)\s*p\s*,\s*m\b/g, '$1pm')          // "ip 12p,m"
      .replace(/\b(?:one|1)\s?\+\s?/g, 'oneplus ')       // "1+ n200", "one + n200"
      .replace(/([a-z]\d{2})5g\b/g, '$1 5g')             // "a325g" -> "a32 5g"
      .replace(/^s (?=note|a\s?\d)/, 'sam ')
      .replace(/\s+/g, ' ').trim()
      .replace(/[\s,.;:\-+=&/\\]+$/, function(m){ return /\+/.test(m) ? '+' : ''; }); // trailing punctuation, keep a final "+"
  }

  // ---- devices counted per entry: two or more means "Multiple devices" ----
  var ANCHORS = [
    /\b(?:iphone|i ?phone|iphn|ip)\s?(?:1[1-7]|[678]s?|x[rs]?|se)(?![0-9.])/g,
    /\bi ?pad\b|\bipads?\b/g,
    /\b(?:moto|motog|motorola)\b/g,
    /\b(?:revvl+|rvl|ravel|revvi|revvll)\b/g,
    /\bmac ?book\b/g, /\bps ?5\b/g, /\b(?:apple ?watch|iwatch|watch)\b/g, /\b(?:z ?)?(?:fold|flip)\s?\d/g,
    /\b(?:sam\s?)?[as]\s?\d{1,2}(?:s|e|fe|u|plus|\+)?\b/g, /\bnote\s?\d{1,2}\b/g
  ];
  function deviceCount(s){
    var n = 0;
    ANCHORS.forEach(function(re){ var m = s.match(re); if (m) n += m.length; });
    return n;
  }
  function isMultiple(s){
    s = s.replace(/\b(i ?pad)\s?a\s?\d{2,4}\b/g, '$1');
    if (/^(?:2|two|tow) phones?$|multiple phon/.test(s)) return true;
    if (/^(?:iphone|ip) ?8 ?\/ ?se$/.test(s)) return false;               // "iPhone 8/SE" is one model label
    var parts = s.split(/\s+(?:and|ans|nd|nc|&|plus(?= ip))\s+|\s*[\/\\,&]\s*|\s+\+\s+|\+(?=\s*(?:ip|sam|moto))|\s*=\s*\d+\s*/)
      .map(function(p){ return p.trim(); }).filter(Boolean);
    var real = parts.filter(function(p){ var c = parseOne(p); return c !== UNKNOWN && c !== SALES; });
    if (real.length >= 2) return true;
    return deviceCount(s) >= 2;
  }

  // ---- one device ----
  function iphone(r){
    r = r.replace(/^mini\s?(\d{2})/, '$1 mini').replace(/^1(1[1-7])(?!\d)/, '$1');  // "mini 12", "112" -> "12"
    var m = /^(1[1-7]|[678]s?|xs|xr|x(?![a-z])|se\s?[23]?|air)(?![0-9.])\s*(.*)$/.exec(r);
    if (!m) return null;
    var g = m[1].replace(/^se.*/, 'se'), v = m[2].replace(/[\s,.]/g, ''), name;
    if (g === 'xs' && /^(m|max|mas|mx)/.test(v)) return 'iPhone XS Max';
    name = 'iPhone ' + ({ xs: 'XS', xr: 'XR', x: 'X', se: 'SE', air: 'Air' }[g] || g);
    var old = /^[678]s?$/.test(g);                      // 6, 6s, 7 and 8 have a Plus but no Pro
    if (g === '16' && /^e(?![a-z])/.test(v)) return name + 'e';
    if (!old && /^(pmx?|mp|mx|prom(ax|ex|x|a)?|promax|pr?max)/.test(v)) return name + ' Pro Max';
    if (/^(plus|pls|plu|pl|pius|\+)/.test(v)) return name + ' Plus';
    if (/^(pro|prp|pr|p)(?![lm])/.test(v)) return name + (old ? ' Plus' : ' Pro');
    if (/^(mini|mmini|mi|mn|m)/.test(v)) return name + ' mini';
    return name;
  }
  function samsung(r, prefixed){
    r = r.replace(/^galaxy\s*/, '').replace(/\ba\s?o(\d)/g, 'a0$1').replace(/\b(\d+g|[45]g|new phone|new)\b/g, ' ').replace(/\s+/g, ' ').trim();
    var m;
    if ((/\btab(let)?\b|\btab(?=\d)/.test(r) && (prefixed || /\b[as]\s?\d/.test(r))) || /^(a\d\+|a\d ?plus) ?tab/.test(r)) {
      var t = r.replace(/\btab(let)?/g, ' ').replace(/\s+/g, ' ').trim();
      if ((m = /\ba\s?(\d)\s*(plus|\+|lite)?/.exec(t))) return 'Galaxy Tab A' + m[1] + (m[2] === 'lite' ? ' Lite' : m[2] ? '+' : '');
      if ((m = /\bs\s?(\d{1,2})\s*(fe|plus|\+)?/.exec(t))) return 'Galaxy Tab S' + m[1] + (m[2] === 'fe' ? ' FE' : m[2] ? '+' : '');
      if ((m = /^(\d)\s*(\+|plus)/.exec(t))) return 'Galaxy Tab A' + m[1] + '+';
      return 'Galaxy Tab (model not noted)';
    }
    if ((m = /\bz\s?(\d)\s?(flip|fold)/.exec(r))) return 'Galaxy Z ' + title(m[2]) + ' ' + m[1];
    if ((m = /^(?:sam|s)?zf(\d)$/.exec(r))) return 'Galaxy Z Fold ' + m[1];
    if ((m = /^(?:[zg]\s?)?(fold|flip|fli)\s?(\d(?!\d))?/.exec(r))) {
      return 'Galaxy Z ' + (m[1] === 'fold' ? 'Fold' : 'Flip') + (m[2] && +m[2] < 10 ? ' ' + m[2] : '');
    }
    if ((m = /^s2(\d)0fe/.exec(r))) return 'Galaxy S2' + m[1] + ' FE';
    if ((m = /^(?:note|not|n)\s?(\d{1,2})\s*(.*)$/.exec(r))) {
      var nv = m[2].replace(/\s/g, '');
      return 'Galaxy Note ' + m[1] + (/^(ultra|ultta|uoltra|u)/.test(nv) ? ' Ultra' : /^(plus|pl|\+)/.test(nv) ? '+' : '');
    }
    if ((m = /^s{1,2}\s?(\d{1,2})\s*(.*)$/.exec(r)) && +m[1] >= 6 && +m[1] <= 26) {
      var sv = m[2].replace(/\s/g, '');
      return 'Galaxy S' + m[1] + (/^(ultra|ulta|ulttra|uiltra|uoltra|u)/.test(sv) ? ' Ultra' : /^(plus|pls|plu|pl|\+)/.test(sv) ? '+'
        : /^fe/.test(sv) ? ' FE' : /^edge/.test(sv) ? ' Edge' : /^e/.test(sv) ? 'e' : '');
    }
    if ((m = /^(2[0-6])\s?(ultra|u|fe|plus|\+)?/.exec(r)) && (m[2] || prefixed)) {
      return 'Galaxy S' + m[1] + (m[2] === 'fe' ? ' FE' : m[2] === 'plus' || m[2] === '+' ? '+' : m[2] ? ' Ultra' : '');
    }
    if ((m = /^10\s?(\+|plus)/.exec(r)) && prefixed) return 'Galaxy S10+';
    if ((m = /^(?:s\s?)?a\s?(\d{1,2})\s?(s|e|fe)?u?(?![a-z0-9])/.exec(r)) || (prefixed && (m = /^(\d{1,2})\s?(s|e)?(?![a-z0-9])/.exec(r)))) {
      var n = m[1].length === 1 && +m[1] <= 9 && /^0/.test(m[1]) ? m[1] : m[1];
      return 'Galaxy A' + n + (m[2] === 'fe' ? ' FE' : m[2] || '');
    }
    if ((m = /^j\s?(\d)/.exec(r))) return 'Galaxy J' + m[1];
    if ((m = /^f\s?(\d{2})$/.exec(r))) return 'Galaxy F' + m[1];
    if (/watch/.test(r)) return 'Galaxy Watch';
    return prefixed ? 'Samsung (model not noted)' : null;
  }
  function moto(r){
    r = r.replace(/\bxt\s?\d+(-\d+)?\b/g, ' ').replace(/\bmodel\b/g, ' ').replace(/\s+/g, ' ').trim();
    var m;
    if (/^n\s?\d{3}/.test(r)) return oneplus(r);
    if (/\b(edge|age)\b/.test(r)) return 'Moto Edge';
    if ((m = /\b(?:razr|rarz|raza)\b\s*(\d{4})?/.exec(r))) return 'Moto Razr' + (m[1] ? ' ' + m[1] : '');
    if (/\bace\b/.test(r)) return 'Moto One 5G Ace';
    if ((m = /^e\s?(\d)/.exec(r))) return 'Moto E' + m[1];
    if ((m = /^z\s?(\d)/.exec(r))) return 'Moto Z' + m[1];
    if (/^\d{2}\s?ultra/.test(r)) return 'Moto (model not noted)';
    r = r.replace(/^[dh](?=[\s\d]|$)/, 'g');
    if (!/^g/.test(r) && /^(stylus|styl|stls|play|power|pure|puru|5g|\d)/.test(r)) r = 'g ' + r;
    if (!/^g/.test(r)) return 'Moto (model not noted)';
    r = r.replace(/^g\s?/, ' ');
    var gen = '', variant = '', five = '', year = '';
    if ((m = /^\s?([5-7])(?![0-9g])/.exec(r))) { gen = m[1]; r = r.slice(m[0].length); }
    if (/\bstyl\w*|\bstls\b|\bstylos\b/.test(r)) variant = ' Stylus';
    else if (/\bplay/.test(r)) variant = ' Play';
    else if (/\bpower\b/.test(r)) variant = ' Power';
    else if (/\b(pure|puru)\b/.test(r)) variant = ' Pure';
    if (/\b5g\b/.test(r)) five = ' 5G';
    if ((m = /(?:^|\D)(20(?:1[5-9]|2\d))(?!\d)/.exec(r))) year = ' ' + m[1];
    else if ((m = /(?:^|[^\d])(2[0-6])(?![\dg])/.exec(r.replace(/\b5g\b/g, ' ')))) year = ' 20' + m[1];
    return 'Moto G' + gen + variant + five + year;
  }
  function oneplus(r){
    var m;
    if ((m = /\bn\s?(\d{2,3})\b/.exec(r)) || (m = /\bnord\s?(\d{2,3})\b/.exec(r))) return 'OnePlus Nord N' + m[1];
    if ((m = /\b(\d{1,2})\s?r\b/.exec(r))) return 'OnePlus ' + m[1] + 'R';
    return 'OnePlus (model not noted)';
  }
  function revvl(r){
    var m;
    r = r.replace(/\b5g\b/g, ' 5g').trim();
    if (/^5\s?g$/.test(r)) return 'REVVL 5G';
    if (/\bv\s?(\+|plus)/.test(r)) return 'REVVL V+';
    if ((m = /^(\d)\s?(\+|plus)/.exec(r))) return 'REVVL ' + m[1] + '+';
    if ((m = /^(\d)(x)?\s*(pro)?/.exec(r))) return 'REVVL ' + m[1] + (m[2] ? 'x' : '') + (m[3] ? ' Pro' : '');
    return 'REVVL (model not noted)';
  }
  function ipad(r){
    var m, n;
    r = r.replace(/\bi ?pads?|\bipd\b|\bipa(?=\d)/g, ' ').replace(/\bi\s/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\bpro\b|pro(?=\d)/.test(r) || /\b12\.9\b/.test(r)) {
      if (/12\.9/.test(r)) return 'iPad Pro 12.9';
      if (/\b11\b|pro11/.test(r)) return 'iPad Pro 11';
      if (/10\.5/.test(r)) return 'iPad Pro 10.5';
      return 'iPad Pro';
    }
    if ((m = /\bair\s?(\d{1,2})?/.exec(r))) return 'iPad Air' + (m[1] ? ' ' + m[1] : '');
    if ((m = /\bmini\s?(\d)?/.exec(r))) return 'iPad mini' + (m[1] ? ' ' + m[1] : '');
    if ((m = /\ba\s?(1[0-9]{1,3})\b/.exec(r))) return m[1].length > 2 ? 'iPad (A' + m[1] + ')' : 'iPad (A' + m[1] + ')';
    if ((m = /\b(10\.5|9\.7)\b/.exec(r))) return 'iPad ' + m[1] + '-inch';
    if ((m = /^11\s+\dth gen/.exec(r))) return 'iPad Pro 11';
    if ((m = /(?:^|\s)(\d{1,2})(?:st|nd|rd|th)?\s?(?:gen\w*|gn|gan|g)?(?:\s|$)/.exec(r + ' ')) && (n = +m[1]) >= 1 && n <= 11) return 'iPad (' + ordinal(n) + ' gen)';
    return 'iPad (model not noted)';
  }

  function parseOne(s){
    var m, r;
    s = s.replace(/\b(new phone|with sim|black|blk|maybe|fix|repair|rerpair|replace|lcd|screen|hdmi|hdi|port|cleaning|clean|controllers?|date|reset|color|red)\b/g, ' ')
         .replace(/\b\d+\s?(gb|tb|mm|inch)\b/g, ' ').replace(/\s+/g, ' ').trim()
         .replace(/^(?:\d+\s*(?:pcs?)?\s*-?\s*|tow\s+|two\s+)(?=(?:i ?p|iphone|ipad|ps|sam|moto))/, '')
         .replace(/^new\s+/, '');
    if (!s || JUNK.indexOf(s) >= 0 || /^[a-wyz]$/.test(s)) return UNKNOWN;
    if (/\b(case|perfume|jewel\w*|jawelary|rolex|sell|buy phone|power bank)\b/.test(s)) return SALES;
    // watches, audio, consoles, computers
    if (/\b(apple ?watch\w*|iwatch|watch se|ws\d|series \d)\b/.test(s)) {
      if (/ultra/.test(s)) return 'Apple Watch Ultra';
      if (/\bse\b/.test(s)) return 'Apple Watch SE';
      m = /(?:series|ws|watch)\s?(\d)\b/.exec(s.replace(/\bs\b/, ''));
      return 'Apple Watch' + (m ? ' Series ' + m[1] : '');
    }
    if (/\bsam\w* watch\b/.test(s)) return 'Galaxy Watch';
    if (/\bwatch\b/.test(s)) return 'Watch (brand not noted)';
    if (/\bairpods?\b/.test(s)) return 'AirPods';
    if (/\bipod\b/.test(s)) return 'iPod';
    if (/\bps ?5\b/.test(s)) return /\bpro\b/.test(s) ? 'PlayStation 5 Pro' : 'PlayStation 5';
    if (/\bps ?4\b/.test(s)) return 'PlayStation 4';
    if (/\b(xbox|x box|xbob)\b/.test(s)) return /series x/.test(s) ? 'Xbox Series X' : /\bone\b/.test(s) ? 'Xbox One' : 'Xbox';
    if (/\b(nintendo|nitendo|tendo)\b/.test(s)) return 'Nintendo Switch';
    if (/\b(mac ?book|mackbook|mcbook|mcbk)\b/.test(s)) return 'MacBook' + (/\bair\b/.test(s) ? ' Air' : /\bpro\b/.test(s) ? ' Pro' : '');
    if (/\b(hp|envy)\b/.test(s)) return 'HP laptop';
    if (/\b(lenovo|think ?pad|yoga)\b/.test(s)) return 'Lenovo laptop';
    if (/\basus rog\b/.test(s)) return 'ASUS laptop';
    if (/\bvaios?\b/.test(s)) return 'Sony VAIO laptop';
    if (/\bgoogle laptop\b/.test(s)) return 'Chromebook';
    if (/\b(laptop|lapto|leptop|lptp)\b/.test(s)) return 'Laptop (brand not noted)';
    // brands
    if (/\b(rev+v?e?l+e?|ravel|ravvl|revvi|revvel|reveel|rvl)(?=\d|\b)/.test(s)) {
      if (/\btab(let)?\b/.test(s)) return 'REVVL Tab';
      return revvl(s.replace(/^.*?\b(rev+v?e?l+e?|ravel|ravvl|revvi|revvel|reveel|rvl)(?=\d|\b)[\s-]*/, ''));
    }
    if (/\b(oneplus|one ?plus|1 ?plus|nord)\b|^op n|^n\s?[1-3]00\b/.test(s)) return oneplus(s);
    if (/\b(pixel|pixle|pixal|pixe|google)(?=\d|\b)/.test(s)) {
      if ((m = /(\d{1,2})\s?(a|pro|xl|fold)?\b/.exec(s))) return 'Pixel ' + m[1] + (m[2] === 'a' ? 'a' : m[2] ? ' ' + (m[2] === 'xl' ? 'XL' : title(m[2])) : '');
      return /\bxl\b/.test(s) ? 'Pixel XL' : 'Pixel (model not noted)';
    }
    if ((m = /^lg\b\s*(.*)$/.exec(s)) || (m = /^(stylo \d)$/.exec(s))) {
      r = m[1];
      if ((m = /stylo\s?(\d)/.exec(r))) return 'LG Stylo ' + m[1];
      if ((m = /\bk\s?(\d{2})/.exec(r))) return 'LG K' + m[1];
      if (/v60/.test(r)) return 'LG V60 ThinQ';
      return 'LG (model not noted)';
    }
    if ((m = /^(?:tablet )?tcl\b\s*(.*)$/.exec(s))) {
      if (/^tablet/.test(s)) return 'TCL tablet';
      r = m[1].replace(/[:\s]/g, '');
      if ((m = /^(\d{2})(x[el])/.exec(r))) return 'TCL ' + m[1] + ' ' + m[2].toUpperCase();
      if ((m = /^k(\d{2})/.exec(r))) return 'TCL K' + m[1];
      return 'TCL (model not noted)';
    }
    if (/\bnokia\b/.test(s)) return /x100|100x/.test(s) ? 'Nokia X100' : 'Nokia (model not noted)';
    if (/^(blu|blue|blue phone)$/.test(s)) return 'BLU';
    if (/^(vortex|votex)$/.test(s)) return 'Vortex';
    if (/\bt ?mobile\b/.test(s)) return /\btab/.test(s) ? 'T-Mobile tablet' : 'T-Mobile (model not noted)';
    if (/^(cloud phone)$/.test(s)) return 'Cloud Mobile';
    if (/^at ?&? ?t propel ?(\d)/.test(s)) return 'AT&T Propel ' + /(\d)/.exec(s)[1];
    if (/^gove?r(n)?ment phone$/.test(s)) return 'Government phone';
    if (/^sky d[ei]vi[cs]es$/.test(s)) return 'Sky Devices';
    if (/^amazon tab/.test(s)) return 'Amazon tablet';
    if (/^asus tab/.test(s)) return 'ASUS tablet';
    if (/^android tab/.test(s)) return 'Android tablet';
    if (/^android$/.test(s)) return 'Android phone (model not noted)';
    // Apple
    if (/\bi ?pad|^ipd\b|^ipa\d|^(air\s?\d|mini\s?\d|pro\s?11)\b/.test(s)) return ipad(/^(air|mini|pro)/.test(s) ? 'ipad ' + s : s);
    if (/^(?:samsung|sumsung|smasung|sams(?=\d)|sam|sm|galaxy)\b|^(?:sam|sams)(?=[a-z]?\d)/.test(s)) {
      r = s.replace(/^(?:samsung|sumsung|smasung|sams|sam|sm)\s*(?:galaxy)?\s*/, '');
      return samsung(r, true);
    }
    if ((m = /^(?:iphoner?|i ?phone|iphn|ipn|ipm(?= ?\d)|ikp|i p|ip|up(?=\d)|tp(?= ?\d)|phone|p(?= \d))\s*(.*)$/.exec(s))) {
      r = m[1];
      if (/^s\s?\d/.test(r) && !/^s2$/.test(r)) return samsung(r, true) || UNKNOWN;
      if (/^s2$/.test(r)) return 'iPhone SE';
      return iphone(r) || 'iPhone (model not noted)';
    }
    if (/^moto|^motorol|^motorwala|^motr\b|^mpto|^moro|^mo g|^mt[\s-]?g|^m g|^xt\s?\d/.test(s)) {
      var ms = s.replace(/\bxt\s?\d+(\s?-\s?\d+)?\b/g, ' ').replace(/\s+/g, ' ').trim();  // model codes like "xt2215"
      return moto(ms.replace(/^(?:motorol+a|motorwala|motog(?=\s|\d|$)|moto|motr|mpto|moro|mo|mt|m)[\s-]*/, function(p){ return /^motog/.test(p) ? 'g ' : ''; }));
    }
    if (/^(?:1[1-7]|[678]s?|x[rs]?|se)(?![0-9.:])/.test(s)) { r = iphone(s); if (r) return r; }
    if ((r = samsung(s, false))) return r;
    if (/^tab(let)?$/.test(s)) return 'Tablet (model not noted)';
    if (/^tablet\b/.test(s)) return 'Tablet (other brand)';
    if (/^z\s?4$/.test(s)) return 'Moto Z4';
    if (/^\d+$/.test(s)) return UNKNOWN;
    return title(s);
  }

  function canonicalModel(raw){
    var t = String(raw == null ? '' : raw).trim();
    if (!t) return '';
    if (/^\d{1,2}:\d{2}\s*(am|pm)?$/i.test(t) || /^\d{4}-\d{2}-\d{2}t/i.test(t)) return UNKNOWN;
    var s = clean(t);
    if (!s) return UNKNOWN;
    if (!/\b(case|perfume|jewel\w*|jawelary|rolex|sell|buy phone|power bank)\b/.test(s) && isMultiple(s)) return MULTI;
    return parseOne(s.replace(/[\/\\,&]/g, ' ').replace(/\s+/g, ' ').trim());
  }

  var api = { canonicalModel: canonicalModel, UNKNOWN: UNKNOWN, MULTI: MULTI, SALES: SALES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PhoneFixModelNames = api;
})(typeof window !== 'undefined' ? window : globalThis);
