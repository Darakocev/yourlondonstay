// Short UI texts written by the booking scripts, translated for the language pages (/es/, /fr/ …).
// Usage: __t("Total") or __t("Code {c} applied: {l}.", {c: "X", l: "10% off"}). English is the fallback.
(function () {
  var K = ["Add your dates to see the price", "average per night", "night", "nights", "Weekly discount", "Monthly discount", "Total",
    "Now select your check-out date.", "The minimum stay from this check-in date is {n} nights.",
    "Your dates are set. Book now and pay securely, or message us on WhatsApp.", "Check-in updated. Now select your check-out date.",
    "Fully booked for now. Message us to hear about cancellations.", "Ask us", "Next free: ", "This code is not valid.",
    "Could not check the code. Please try again.", "Code {c} applied: {l}.", "Code", "Add date"];
  var D = {
    es: ["Añade tus fechas para ver el precio", "media por noche", "noche", "noches", "Descuento semanal", "Descuento mensual", "Total",
      "Ahora elige tu fecha de salida.", "La estancia mínima desde esta fecha de llegada es de {n} noches.",
      "Tus fechas están listas. Reserva ahora y paga de forma segura, o escríbenos por WhatsApp.", "Llegada actualizada. Ahora elige tu fecha de salida.",
      "Completo por ahora. Escríbenos para saber si hay cancelaciones.", "Pregúntanos", "Próximas fechas libres: ", "Este código no es válido.",
      "No se pudo comprobar el código. Inténtalo de nuevo.", "Código {c} aplicado: {l}.", "Código", "Añadir fecha"],
    fr: ["Ajoutez vos dates pour voir le prix", "en moyenne par nuit", "nuit", "nuits", "Réduction semaine", "Réduction mois", "Total",
      "Choisissez maintenant votre date de départ.", "Le séjour minimum à partir de cette date d’arrivée est de {n} nuits.",
      "Vos dates sont choisies. Réservez et payez en toute sécurité, ou écrivez-nous sur WhatsApp.", "Arrivée modifiée. Choisissez maintenant votre date de départ.",
      "Complet pour le moment. Écrivez-nous pour être prévenu en cas d’annulation.", "Nous demander", "Prochaines dates libres : ", "Ce code n’est pas valide.",
      "Impossible de vérifier le code. Réessayez.", "Code {c} appliqué : {l}.", "Code", "Ajouter une date"],
    de: ["Geben Sie Ihre Daten ein, um den Preis zu sehen", "im Schnitt pro Nacht", "Nacht", "Nächte", "Wochenrabatt", "Monatsrabatt", "Gesamt",
      "Wählen Sie jetzt Ihr Abreisedatum.", "Der Mindestaufenthalt ab diesem Anreisedatum beträgt {n} Nächte.",
      "Ihre Termine stehen. Jetzt buchen und sicher bezahlen oder uns auf WhatsApp schreiben.", "Anreise geändert. Wählen Sie jetzt Ihr Abreisedatum.",
      "Derzeit ausgebucht. Schreiben Sie uns, um von Stornierungen zu erfahren.", "Fragen Sie uns", "Nächste freie Termine: ", "Dieser Code ist ungültig.",
      "Der Code konnte nicht geprüft werden. Bitte erneut versuchen.", "Code {c} eingelöst: {l}.", "Code", "Datum wählen"],
    pt: ["Adicione as suas datas para ver o preço", "média por noite", "noite", "noites", "Desconto semanal", "Desconto mensal", "Total",
      "Agora escolha a data de check-out.", "A estadia mínima a partir desta data de check-in é de {n} noites.",
      "As suas datas estão definidas. Reserve e pague em segurança, ou fale connosco no WhatsApp.", "Check-in atualizado. Agora escolha a data de check-out.",
      "Esgotado de momento. Fale connosco para saber de cancelamentos.", "Pergunte-nos", "Próximas datas livres: ", "Este código não é válido.",
      "Não foi possível verificar o código. Tente novamente.", "Código {c} aplicado: {l}.", "Código", "Adicionar data"],
    ru: ["Укажите даты, чтобы увидеть цену", "в среднем за ночь", "ночь", "ноч.", "Скидка за неделю", "Скидка за месяц", "Итого",
      "Теперь выберите дату выезда.", "Минимальный срок проживания с этой даты заезда — {n} ноч.",
      "Даты выбраны. Забронируйте и оплатите безопасно или напишите нам в WhatsApp.", "Дата заезда изменена. Теперь выберите дату выезда.",
      "Сейчас всё занято. Напишите нам, чтобы узнать об отменах.", "Спросите нас", "Ближайшие свободные даты: ", "Этот код недействителен.",
      "Не удалось проверить код. Попробуйте ещё раз.", "Код {c} применён: {l}.", "Код", "Выбрать дату"],
    zh: ["选择日期即可查看价格", "每晚均价", "晚", "晚", "周住优惠", "月住优惠", "总计",
      "请选择退房日期。", "从该入住日期起最少需住 {n} 晚。",
      "日期已选好。立即预订并安全付款，或通过 WhatsApp 联系我们。", "入住日期已更新。请选择退房日期。",
      "目前已订满。给我们发消息，了解是否有取消的空房。", "咨询我们", "最近空房：", "此优惠码无效。",
      "无法验证优惠码，请重试。", "已使用优惠码 {c}：{l}。", "优惠码", "选择日期"],
    ja: ["日程を入力すると料金が表示されます", "1 泊あたりの平均", "泊", "泊", "週割", "月割", "合計",
      "次にチェックアウト日を選択してください。", "このチェックイン日からの最低宿泊数は {n} 泊です。",
      "日程が決まりました。今すぐ予約して安全にお支払いいただくか、WhatsApp でご連絡ください。", "チェックイン日を変更しました。次にチェックアウト日を選択してください。",
      "現在満室です。キャンセル情報はメッセージでお問い合わせください。", "お問い合わせ", "次の空室：", "このコードは無効です。",
      "コードを確認できませんでした。もう一度お試しください。", "コード {c} を適用しました：{l}。", "コード", "日付を追加"],
    ar: ["أضف تواريخك لمعرفة السعر", "متوسط الليلة", "ليلة", "ليالٍ", "خصم أسبوعي", "خصم شهري", "المجموع",
      "اختر الآن تاريخ المغادرة.", "الحد الأدنى للإقامة من تاريخ الوصول هذا هو {n} ليالٍ.",
      "تم تحديد تواريخك. احجز الآن وادفع بأمان، أو راسلنا عبر واتساب.", "تم تحديث تاريخ الوصول. اختر الآن تاريخ المغادرة.",
      "محجوز بالكامل حاليًا. راسلنا لمعرفة الإلغاءات.", "اسألنا", "أقرب تواريخ متاحة: ", "هذا الرمز غير صالح.",
      "تعذّر التحقق من الرمز. حاول مرة أخرى.", "تم تطبيق الرمز {c}: {l}.", "الرمز", "أضف التاريخ"],
    hi: ["कीमत देखने के लिए अपनी तारीखें जोड़ें", "प्रति रात औसत", "रात", "रातें", "साप्ताहिक छूट", "मासिक छूट", "कुल",
      "अब अपनी चेक-आउट तारीख चुनें।", "इस चेक-इन तारीख से न्यूनतम ठहराव {n} रातें है।",
      "आपकी तारीखें तय हो गईं। अभी बुक करें और सुरक्षित भुगतान करें, या WhatsApp पर हमें मैसेज करें।", "चेक-इन बदल गया। अब अपनी चेक-आउट तारीख चुनें।",
      "फ़िलहाल पूरी तरह बुक है। रद्दीकरण के बारे में जानने के लिए हमें मैसेज करें।", "हमसे पूछें", "अगली खाली तारीखें: ", "यह कोड मान्य नहीं है।",
      "कोड जाँचा नहीं जा सका। कृपया फिर कोशिश करें।", "कोड {c} लागू हुआ: {l}।", "कोड", "तारीख जोड़ें"],
    id: ["Masukkan tanggal untuk melihat harga", "rata-rata per malam", "malam", "malam", "Diskon mingguan", "Diskon bulanan", "Total",
      "Sekarang pilih tanggal check-out Anda.", "Masa inap minimum dari tanggal check-in ini adalah {n} malam.",
      "Tanggal Anda sudah ditetapkan. Pesan sekarang dan bayar dengan aman, atau kirimi kami pesan di WhatsApp.", "Check-in diperbarui. Sekarang pilih tanggal check-out Anda.",
      "Saat ini penuh. Kirimi kami pesan untuk info pembatalan.", "Tanya kami", "Tanggal kosong berikutnya: ", "Kode ini tidak valid.",
      "Kode tidak dapat diperiksa. Silakan coba lagi.", "Kode {c} diterapkan: {l}.", "Kode", "Pilih tanggal"]
  };
  var lang = document.documentElement.getAttribute("data-page-lang"), row = D[lang], map = {};
  if (row) K.forEach(function (k, i) { map[k] = row[i]; });
  window.__t = function (k, v) {
    var s = map[k] || k;
    if (v) Object.keys(v).forEach(function (n) { s = s.split("{" + n + "}").join(v[n]); });
    return s;
  };
  window.__locale = document.documentElement.lang || "en-GB";
  if (window.__locale === "en") window.__locale = "en-GB";
})();
