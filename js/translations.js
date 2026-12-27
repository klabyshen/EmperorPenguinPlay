/*
 * Tüm ekran metinleri, Türkçe ve İngilizce.
 * HTML'de data-i18n="anahtar" (metin) ve data-i18n-label="anahtar" (aria-label) kullanılır.
 * {ad} yer tutucuları t() ile doldurulur; değer fonksiyonsa parametrelerle çağrılır.
 */
EPP.defs.i18n = function (EPP) {
  'use strict';

  function joinWith(word) {
    return function (a) {
      return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + word + ' ' + a[a.length - 1];
    };
  }
  var listTr = joinWith('ve'), listEn = joinWith('and');

  var TEXT = {
    tr: {
      metaDescription: 'Her satıra, sütuna ve renkli buz bölgesine bir imparator penguen yerleştirilen mantık bulmacası.',
      openHelp: 'Nasıl oynanır', openStats: 'İstatistik', openSettings: 'Ayarlar', language: 'Dil',
      game: 'Oyun', board: 'Oyun tahtası', time: 'Süre', loading: 'Buz hazırlanıyor…',
      result: 'Sonuç', askHint: 'İpucu iste', idleTitle: 'Takıldınız mı?', idleText: 'İsterseniz sıradaki mantıklı adımı göstereyim.',
      panel: 'Oyun paneli',
      undo: 'Geri al', redo: 'Yinele', clear: 'Temizle', hint: 'İpucu', close: 'Kapat', ok: 'Tamam', cancel: 'Vazgeç',
      size: 'Tahta boyutu (N×N)', level: 'Zorluk', newGame: 'Yeni oyun', oneMore: 'Bir bulmaca daha',
      level1: 'Kolay', level2: 'Orta', level3: 'Zor',
      levelNote1: 'Tek kalan kareler ve doğrudan elemelerle çözülür.',
      levelNote2: 'Kareleri ve bölgeleri ikişer ikişer karşılaştırmak gerekir.',
      levelNote3: 'Birçok bölgeyi birlikte düşünmek ve birkaç adım ileriyi görmek gerekir.',
      count: function (p) { return p.placed + '/' + p.n + ' penguen' + (p.hints ? ', ' + p.hints + ' ipucu' : ''); },

      helpIntro: 'İmparator penguenleri buza öyle yerleştirin ki:',
      helpRule1: 'Her satırda, her sütunda ve her renkli bölgede tam bir penguen olsun.',
      helpRule2: 'Hiçbir penguen bir diğerine değmesin, çaprazdan bile.',
      helpUnique: 'Her bulmacanın tek çözümü vardır ve tahmin etmeden, mantıkla bulunur.',
      helpHints: 'Takılırsanız imparatordan ipucu alabilirsiniz, ama ipucu kullanılan oyun istatistiğe kaydedilmez.',
      controls: 'Kontroller',
      ctlTap: 'Dokun / tıkla', ctlTapText: 'X, sonra penguen, sonra boş',
      ctlDrag: 'Sürükle', ctlDragText: 'Birden çok kareye X koy ya da X’leri sil',
      ctlRight: 'Sağ tık', ctlRightText: 'Doğrudan penguen',
      ctlKeys: 'Klavye', ctlKeysText: 'Oklar gezinir, Boşluk değiştirir, X işaretler, P penguen koyar, Ctrl+Z geri alır',

      colSize: 'Boyut', colSolved: 'Çözülen', colBest: 'En iyi', colAverage: 'Ortalama',
      statsNote: 'İpucu kullanılan oyunlar istatistiğe kaydedilmez.', resetStats: 'İstatistiği sıfırla',
      resetTitle: 'İstatistik silinsin mi?', resetText: 'Tüm çözüm sayıları ve en iyi süreler kalıcı olarak silinir.', reset: 'Sıfırla',

      showErrors: 'Hataları göster', showErrorsNote: 'Kural bozan penguenler kırmızı olur',
      autoCross: 'Otomatik X', autoCrossNote: 'Penguen koyunca elenen kareler işaretlenir',
      theme: 'Görünüm', themeAuto: 'Otomatik', themeLight: 'Kutup günü', themeDark: 'Kutup gecesi',

      leaveTitle: 'Bu oyunu bırakıyor musunuz?', leaveText: 'Yeni oyun başlatırsanız şu anki ilerlemeniz silinir.', leaveYes: 'Yeni oyun başlat',

      winTitle: 'Bütün penguenler yerleşti!',
      winText: '{size} {level} bulmacayı {time} sürede çözdünüz.',
      winBest: ' Yeni en iyi süreniz!', winCompare: ' En iyi süreniz {best}.',
      winHinted: ' İpucu kullandığınız için istatistiğe kaydedilmedi.',

      cell: 'Satır {row}, sütun {col}, {color} bölge, {state}',
      stateEmpty: 'boş', stateCross: 'X', statePenguin: 'penguen', stateBad: ', kural bozuyor',

      // Birimler: 0 satır, 1 sütun, 2 bölge
      where: function (p) {
        var word = [['satırda', 'satırlarda'], ['sütunda', 'sütunlarda'], ['bölgede', 'bölgelerde']][p.kind][p.names.length > 1 ? 1 : 0];
        return listTr(p.names.map(function (x) { return p.kind === 2 ? x : x + '.'; })) + ' ' + word;
      },
      hintMistakeTitle: 'Önce bir hatayı düzeltelim',
      hintWrongPenguin: function (p) { return p.many ? 'İşaretli penguenler yanlış yerde.' : 'İşaretli penguen yanlış yerde.'; },
      hintWrongCross: function (p) { return p.many ? 'İşaretli karelerde X olmamalı.' : 'İşaretli karede X olmamalı.'; },
      hintSingleTitle: 'Tek kare kaldı',
      hintSingle: '{units} penguen gelebilecek tek kare burası.',
      hintGroupTitle: function (p) { return ['Sıkışan penguen', 'İkili grup', 'Üçlü grup', 'Dörtlü grup', 'Beşli grup', 'Altılı grup'][p.k - 1]; },
      hintGroup: function (p) {
        return p.units + ' boş kalan karelerin hepsi ' + p.targets + '. ' +
          (p.k === 1 ? 'Oranın pengueni buradan geleceği için' : 'Bu ' + p.k + ' penguen oraları dolduracağı için') +
          (p.many ? ' X’li kareler elenir.' : ' X’li kare elenir.');
      },
      hintBlockerTitle: 'Yer bırakmayan kare',
      hintBlocker: function (p) { return (p.many ? 'X’li karelerden birine' : 'X’li kareye') + ' penguen koyarsanız ' + p.units + ' yer kalmaz.'; },
      hintChainTitle: 'Bir adım ileri düşünün',
      hintChain: function (p) {
        return 'X’li kareye penguen koyduğunuzu varsayın: ' +
          p.steps.map(function (s, i) { return s + ' yalnızca ' + (i + 1) + ' numaralı kare kalır'; })
            .concat(p.units + ' hiç yer kalmaz').join(', ') + '. Demek ki orada penguen olamaz.';
      },
      doFix: 'Düzelt', doPlace: 'Pengueni koy', doCross: 'X koy',
      colors: ['Mavi', 'Turuncu', 'Yeşil', 'Kırmızı', 'Mor', 'Sarı', 'Turkuaz', 'Pembe', 'Kahverengi', 'Gri', 'Lacivert', 'Zeytin yeşili']
    },

    en: {
      metaDescription: 'A logic puzzle: place one emperor penguin in every row, column and coloured ice region.',
      openHelp: 'How to play', openStats: 'Statistics', openSettings: 'Settings', language: 'Language',
      game: 'Game', board: 'Game board', time: 'Time', loading: 'Preparing the ice…',
      result: 'Result', askHint: 'Ask for a hint', idleTitle: 'Stuck?', idleText: 'I can show you the next logical step.',
      panel: 'Game panel',
      undo: 'Undo', redo: 'Redo', clear: 'Clear', hint: 'Hint', close: 'Close', ok: 'OK', cancel: 'Cancel',
      size: 'Board size (N×N)', level: 'Difficulty', newGame: 'New game', oneMore: 'One more puzzle',
      level1: 'Easy', level2: 'Medium', level3: 'Hard',
      levelNote1: 'Solved with last remaining squares and direct eliminations.',
      levelNote2: 'You need to compare squares and regions in pairs.',
      levelNote3: 'You need to weigh several regions at once and look a few steps ahead.',
      count: function (p) {
        return p.placed + '/' + p.n + ' penguins' + (p.hints ? ', ' + p.hints + (p.hints > 1 ? ' hints' : ' hint') : '');
      },

      helpIntro: 'Place the emperor penguins on the ice so that:',
      helpRule1: 'Every row, every column and every coloured region has exactly one penguin.',
      helpRule2: 'No penguin touches another, not even diagonally.',
      helpUnique: 'Every puzzle has a single solution that you can reach with logic, without guessing.',
      helpHints: 'If you get stuck, the emperor can give you a hint, but games solved with hints are not saved to your statistics.',
      controls: 'Controls',
      ctlTap: 'Tap / click', ctlTapText: 'X, then penguin, then empty',
      ctlDrag: 'Drag', ctlDragText: 'Mark several squares with X, or erase them',
      ctlRight: 'Right click', ctlRightText: 'Place a penguin directly',
      ctlKeys: 'Keyboard', ctlKeysText: 'Arrows move, Space cycles, X marks, P places a penguin, Ctrl+Z undoes',

      colSize: 'Size', colSolved: 'Solved', colBest: 'Best', colAverage: 'Average',
      statsNote: 'Games solved with hints are not saved here.', resetStats: 'Reset statistics',
      resetTitle: 'Delete statistics?', resetText: 'All solve counts and best times will be permanently deleted.', reset: 'Reset',

      showErrors: 'Show mistakes', showErrorsNote: 'Penguins that break a rule turn red',
      autoCross: 'Automatic X', autoCrossNote: 'Placing a penguin marks the squares it rules out',
      theme: 'Appearance', themeAuto: 'Automatic', themeLight: 'Polar day', themeDark: 'Polar night',

      leaveTitle: 'Leave this game?', leaveText: 'Starting a new game deletes your current progress.', leaveYes: 'Start new game',

      winTitle: 'Every penguin has a home!',
      winText: 'You solved the {size} {level} puzzle in {time}.',
      winBest: ' That is your new best time!', winCompare: ' Your best time is {best}.',
      winHinted: ' You used a hint, so it was not saved to your statistics.',

      cell: 'Row {row}, column {col}, {color} region, {state}',
      stateEmpty: 'empty', stateCross: 'X', statePenguin: 'penguin', stateBad: ', breaks a rule',

      where: function (p) {
        var many = p.names.length > 1;
        if (p.kind === 2) return 'in the ' + listEn(p.names) + (many ? ' regions' : ' region');
        return 'in ' + ['row', 'column'][p.kind] + (many ? 's ' : ' ') + listEn(p.names);
      },
      hintMistakeTitle: 'Let’s fix a mistake first',
      hintWrongPenguin: function (p) { return p.many ? 'The highlighted penguins are in the wrong place.' : 'The highlighted penguin is in the wrong place.'; },
      hintWrongCross: function (p) { return p.many ? 'The highlighted squares should not have an X.' : 'The highlighted square should not have an X.'; },
      hintSingleTitle: 'One square left',
      hintSingle: 'This is the only square left for a penguin {units}.',
      hintGroupTitle: function (p) { return ['A cornered penguin', 'A group of two', 'A group of three', 'A group of four', 'A group of five', 'A group of six'][p.k - 1]; },
      hintGroup: function (p) {
        return 'All the open squares ' + p.units + ' are ' + p.targets + '. ' +
          (p.k === 1 ? 'That penguin has to stand there' : 'Those ' + p.k + ' penguins will fill them') +
          (p.many ? ', so the squares marked X are ruled out.' : ', so the square marked X is ruled out.');
      },
      hintBlockerTitle: 'A square that leaves no room',
      hintBlocker: function (p) { return 'A penguin on ' + (p.many ? 'any square' : 'the square') + ' marked X would leave no room ' + p.units + '.'; },
      hintChainTitle: 'Think one step ahead',
      hintChain: function (p) {
        return 'Suppose a penguin stands on the square marked X. Then ' +
          p.steps.map(function (s, i) { return 'only square ' + (i + 1) + ' is left ' + s; })
            .concat('there is no room at all ' + p.units).join(', ') + '. So no penguin can stand there.';
      },
      doFix: 'Fix it', doPlace: 'Place penguin', doCross: 'Place X',
      colors: ['Blue', 'Orange', 'Green', 'Red', 'Purple', 'Yellow', 'Turquoise', 'Pink', 'Brown', 'Gray', 'Navy', 'Olive']
    }
  };

  var lang = 'en';

  function t(key, params) {
    var v = TEXT[lang][key];
    if (v === undefined) throw new Error('Eksik metin: ' + lang + '.' + key);
    if (typeof v === 'function') return v(params || {});
    if (typeof v !== 'string') return v;
    return v.replace(/\{(\w+)\}/g, function (_, k) { return params[k]; });
  }

  EPP.I18n = {
    TEXT: TEXT,
    t: t,
    get: function () { return lang; },
    set: function (l) { lang = TEXT[l] ? l : 'en'; }
  };
};
EPP.defs.i18n(EPP);
