/* Every sentence on the screens, in English and in Hindi. The shlokas and their meanings are in data/. */
(function (root) {
  'use strict';
  const GITA = root.GITA || require('./core.js');
  const { QUIZ_LENGTH: FULL, PASS_MARK: PASS, SHORT_LENGTH: TEN, LOTUS_MARK: LOTUS } = GITA.core;
  const dash = (v) => v.replace('-', '–');

  GITA.words = {
    en: {
      map: 'Map', settings: 'Settings', chapters: 'Chapters', level: (n) => `Level ${n}`, shloka: (v) => `${v.includes('-') ? 'Shlokas' : 'Shloka'} ${dash(v)}`, and: ' and ',
      outOf: (k, all) => `${k} of ${all}`, lampsLit: (k, all) => `${k} of ${all} lamps lit`, stars: (k, all) => `${k} of ${all} stars`,
      preview: 'Preview', previewHint: 'Every level is open and progress is not saved', close: 'Close', ok: 'Done',
      notSaving: 'This browser is not saving data, so your progress will be lost when you close the page.',

      /* Map and chapter list */
      welcome: 'Hear every shloka and pass the quiz to open the next level. Eighteen levels lead to the golden temple.',
      start: 'Start level 1', play: (n) => `Play level ${n}`, seeCertificate: 'See your certificate', about: 'About this game', aboutShort: 'About', language: 'Language',
      passedWith: (k) => `passed with ${k} of ${FULL}`, locked: 'locked', lotuses: (k) => `${k} ${k === 1 ? 'lotus' : 'lotuses'} from the ten-question quizzes`,
      isLocked: (n) => `Level ${n} is locked. Complete every shloka of level ${n - 1} and pass its quiz to open it.`,
      chaptersLead: 'Complete every shloka of a chapter and pass its quiz to open the next one.',
      rowLocked: (n) => `Locked. Complete level ${n - 1} and pass its quiz.`, rowReady: 'All shlokas complete. Take the quiz.', rowOpen: 'Open. Start here.',

      /* Level page */
      count: (shlokas, parts) => `${shlokas} shlokas${shlokas === parts ? '' : `, read in ${parts} parts`}.`,
      allLit: 'All lamps are lit.', someLit: (k, all) => `${k} of ${all} lamps are lit.`, eachLights: 'Each one lights a lamp on this tower.', everyThree: `After every three you answer ${TEN} questions.`,
      lotusesWon: (k, all) => `${k} of ${all} lotuses won.`, bestSoFar: (k) => `Your best quiz so far is ${k} of ${FULL}. Read the chapter again to open the quiz.`,
      takeQuiz: 'Take the quiz', quizAgain: 'Take the quiz again', startReading: 'Start reading', continueReading: 'Continue reading', hearChapter: 'Hear the chapter again',
      quizClosed: 'Hear every shloka in this level first. Then the quiz opens.', notLoaded: 'This level did not load', notLoadedHelp: 'Check your connection, then try again. Your progress is safe.', tryAgain: 'Try again',

      /* Reader */
      ofAll: (all) => ` of ${all}`, steps: { sa: ['Shloka', 'Hear the shloka'], en: ['Summary', 'Hear the English summary'], hi: ['हिंदी', 'Hear the Hindi explanation'] },
      previous: 'Previous shloka', rail: 'Shlokas in this level', heard: (name) => `${name}, heard`, tenAbout: (list) => `${TEN} questions about shlokas ${list}`, best: (k) => `, best result ${k} of ${TEN}`,
      listen: 'Listen', listenAgain: 'Listen again', pause: 'Pause', resume: 'Resume', nextShloka: ['Next', ' shloka'], tenQuestions: `${TEN} questions`, goQuiz: 'Go to the quiz',
      waitNext: (s) => `Next in ${s} s`, waitTen: (s) => `Questions in ${s} s`, waitQuiz: (s) => `Quiz in ${s} s`,
      waitHelp: 'Listen to this shloka or take a moment to read it. Then the next one opens.', quizOpen: 'Every lamp on this tower is lit. The quiz is open.',
      noVoice: { en: 'Your device has no English voice, so this part is shown without sound. See Settings for how to add one.', hi: 'Your device has no Hindi voice, so this part is shown without sound. See Settings for how to add one.' },
      showTranslation: 'Show Srila Prabhupada’s translation', hideTranslation: 'Hide Srila Prabhupada’s translation', translation: (ref) => `Bhagavad-gita As It Is ${dash(ref)}, on Vedabase`,
      closeTranslation: 'Hide the translation', translationHelp: 'Scroll down to Translation. Nothing showing? It needs the internet.', openVedabase: 'Open it on Vedabase',

      /* Sharing */
      share: 'Share', shareShloka: 'Share this shloka', gita: (ref) => `Bhagavad Gita ${dash(ref)}`, playHere: 'Gita Yatra, a game through the whole Gita:',
      sharePass: (n, title, k) => `I passed level ${n} of Gita Yatra, “${title}”, with ${k} of ${FULL} right.`, shareAll: 'I have heard all 700 shlokas of the Bhagavad Gita in Gita Yatra.',
      copied: 'Copied. Paste it into any message.', notCopied: 'This browser did not allow copying.',

      /* Quiz of a chapter */
      quizTitle: 'Hit the eye of the fish', firstArrow: 'Take the first arrow', stages: ['Easy', 'Medium', 'Hard'],
      quizLead: (n) => `Arjuna won his contest by looking at nothing but the eye. You have ${FULL} arrows. Hit the eye ${PASS} times to ${n < 18 ? `open level ${n + 1}` : 'finish the yatra'}.`,
      quizHow: 'Five right answers take you from easy to medium, and five more to hard. If you miss, the next question stays at the same difficulty. In the hard questions the choices look almost the same.',
      quizRule: `Your result comes after all ${FULL} questions. With fewer than ${PASS} right, you read the chapter again from the first shloka.`,
      arrow: (k) => `Arrow ${k} of ${FULL}`, streak: 'On a streak', hit: 'You hit the eye.', missed: 'Missed. The answer is:', reached: ['', 'The medium questions start now.', 'The hard questions start now. Read every word.'],
      nextArrow: 'Next arrow', seeResult: 'See your result', check: 'Check', clear: 'Start over', line: 'Your line', claim: 'Answer given:', known: (name) => `This is ${name}.`, truth: 'The true answer is:',
      score: (k) => `${k} of ${FULL} arrows hit the eye.`, passed: (n) => (n === 18 ? 'You have completed the Gita' : `You passed level ${n}`), goLevel: (n) => `Go to level ${n}`, getCertificate: 'Get your certificate', backToMap: 'Back to the map', seeMap: 'See the map', review: 'Worth hearing once more',
      failed: 'You did not pass this time', need: `You need ${PASS} to pass.`, again: 'Read again carefully', voice: 'Srila Prabhupada speaking in New York, 1966', credit: 'Srila Prabhupada, lecture in New York, February 1966.', hearVanipedia: 'Hear it on Vanipedia',
      missedRefs: (list) => `The questions you missed were about shlokas ${list}.`, fromStart: (v) => `Start again from ${v.includes('-') ? 'shlokas' : 'shloka'} ${dash(v)}`,

      /* Ten questions after every three shlokas */
      question: (k) => `Question ${k} of ${TEN}`, three: (list) => `Shlokas ${list}`, aim: `Get ${LOTUS} right to win a lotus.`, right: 'Right.', wrong: 'Not quite. The answer is:', nextQuestion: 'Next question',
      ten: (k) => `${k} of ${TEN} right`, lotus: 'You won a lotus.', hasLotus: 'You already have this lotus.', noLotus: `${LOTUS} right answers win a lotus. To try again, tap its bud in the row of lamps.`, hearOnce: 'Hear these three shlokas once more, then go on.',
      goOn: (v) => `Go on to ${v.includes('-') ? 'shlokas' : 'shloka'} ${dash(v)}`, toQuiz: 'Go to the chapter quiz', hearThree: 'Hear these three again', skip: 'Skip',

      /* Certificate */
      certifies: 'This certifies that', seeker: 'A seeker of the Gita', certName: 'Name on the certificate', print: 'Print or save as PDF',
      certText: (k) => `heard all 700 shlokas of the Bhagavad Gita and passed the quiz of each of its 18 chapters${k ? `, with ${k} of ${18 * FULL} arrows on the mark` : ''}.`,

      /* Settings */
      voiceOn: 'Read aloud', auto: 'Go to the next shloka by itself', roman: 'Show the shloka in roman letters', sounds: 'Bell, bow and conch sounds', short: `${TEN} questions after every three shlokas`,
      size: 'Text size', sizes: ['Normal', 'Large', 'Extra large'], speed: 'Reading speed', volume: 'Volume', voices: { sa: 'Shloka voice', en: 'English voice', hi: 'Hindi voice' },
      noVoiceHelp: { en: 'This device has no English voice, so the summary is paced without sound.', hi: 'This device has no Hindi voice, so the shloka and the Hindi explanation are paced without sound. Chrome or Microsoft Edge on a computer with an internet connection has a Hindi voice. You can also add Hindi in your device settings, under speech or text-to-speech.' },
      install: 'Install as an app', erase: 'Erase my progress', eraseSure: 'Press again to erase everything', erased: 'Your progress is erased.',

      aboutText: (vedabase, vanipedia) => [
        'Gita Yatra covers all 700 shlokas of the Bhagavad Gita. The shloka numbers, groupings and the way each verse is understood follow <cite>Bhagavad-gita As It Is</cite> by His Divine Grace A.C. Bhaktivedanta Swami Prabhupada.',
        `The short English meanings, the Hindi explanations and the questions were written for this game. They are summaries, not his translation. Press “Show Srila Prabhupada’s translation” under any shloka to read his exact words and purport on ${vedabase}.`,
        `When a quiz is not passed, you hear Srila Prabhupada himself, in a lecture from 1966. The recording plays from the YouTube channel of ${vanipedia}.`,
        'After your first visit the game also opens without the internet. To keep it on your phone, use “Install app” or “Add to Home Screen” in your browser’s menu.',
        'Your progress is kept only in this browser. This is an independent study project and is not connected with the Bhaktivedanta Book Trust, Vedabase or Vanipedia.',
      ],
    },

    hi: {
      map: 'नक्शा', settings: 'सेटिंग', chapters: 'अध्याय', level: (n) => `स्तर ${n}`, shloka: (v) => `श्लोक ${dash(v)}`, and: ' और ',
      outOf: (k, all) => `${all} में से ${k}`, lampsLit: (k, all) => `${all} में से ${k} दीप जले`, stars: (k, all) => `${all} में से ${k} सितारे`,
      preview: 'झलक', previewHint: 'सभी स्तर खुले हैं और प्रगति सहेजी नहीं जाती', close: 'बंद कीजिए', ok: 'ठीक है',
      notSaving: 'यह ब्राउज़र जानकारी नहीं सहेज रहा है, इसलिए पेज बंद करने पर आपकी प्रगति मिट जाएगी।',

      welcome: 'हर श्लोक सुनिए और प्रश्नोत्तरी में उत्तीर्ण होकर अगला स्तर खोलिए। अठारह स्तर आपको सुनहरे मंदिर तक ले जाते हैं।',
      start: 'स्तर 1 शुरू कीजिए', play: (n) => `स्तर ${n} खेलिए`, seeCertificate: 'अपना प्रमाणपत्र देखिए', about: 'इस खेल के बारे में', aboutShort: 'परिचय', language: 'भाषा',
      passedWith: (k) => `उत्तीर्ण, ${FULL} में से ${k} सही`, locked: 'अभी बंद है', lotuses: (k) => `दस-दस प्रश्नों से जीते हुए कमल: ${k}`,
      isLocked: (n) => `स्तर ${n} अभी बंद है। इसे खोलने के लिए स्तर ${n - 1} के सभी श्लोक पूरे कीजिए और उसकी प्रश्नोत्तरी में उत्तीर्ण होइए।`,
      chaptersLead: 'अध्याय के सभी श्लोक पूरे कीजिए और उसकी प्रश्नोत्तरी में उत्तीर्ण होकर अगला अध्याय खोलिए।',
      rowLocked: (n) => `अभी बंद है। पहले स्तर ${n - 1} पूरा कीजिए और उसकी प्रश्नोत्तरी में उत्तीर्ण होइए।`, rowReady: 'सभी श्लोक पूरे हुए। अब प्रश्नोत्तरी खेलिए।', rowOpen: 'खुला है। यहाँ से शुरू कीजिए।',

      count: (shlokas, parts) => `${shlokas} श्लोक${shlokas === parts ? '' : `, ${parts} भागों में`}।`,
      allLit: 'सभी दीप जल चुके हैं।', someLit: (k, all) => `${all} में से ${k} दीप जल चुके हैं।`, eachLights: 'हर भाग से इस दीपस्तंभ का एक दीप जलता है।', everyThree: `हर तीन श्लोकों के बाद ${TEN} प्रश्न आते हैं।`,
      lotusesWon: (k, all) => `${all} में से ${k} कमल जीते।`, bestSoFar: (k) => `अब तक का आपका सबसे अच्छा परिणाम ${FULL} में से ${k} है। प्रश्नोत्तरी खोलने के लिए अध्याय फिर पढ़िए।`,
      takeQuiz: 'प्रश्नोत्तरी खेलिए', quizAgain: 'प्रश्नोत्तरी फिर खेलिए', startReading: 'पढ़ना शुरू कीजिए', continueReading: 'आगे पढ़िए', hearChapter: 'अध्याय फिर सुनिए',
      quizClosed: 'पहले इस स्तर के सभी श्लोक सुनिए। फिर प्रश्नोत्तरी खुलेगी।', notLoaded: 'यह स्तर खुल नहीं पाया', notLoadedHelp: 'इंटरनेट जाँचिए और फिर कोशिश कीजिए। आपकी प्रगति सुरक्षित है।', tryAgain: 'फिर कोशिश कीजिए',

      ofAll: (all) => ` / ${all}`, steps: { sa: ['श्लोक', 'श्लोक सुनिए'], en: ['अंग्रेज़ी', 'अंग्रेज़ी सारांश सुनिए'], hi: ['हिंदी', 'हिंदी व्याख्या सुनिए'] },
      previous: 'पिछला श्लोक', rail: 'इस स्तर के श्लोक', heard: (name) => `${name}, सुना हुआ`, tenAbout: (list) => `श्लोक ${list} के ${TEN} प्रश्न`, best: (k) => `, सबसे अच्छा परिणाम ${TEN} में से ${k}`,
      listen: 'सुनिए', listenAgain: 'फिर सुनिए', pause: 'रोकिए', resume: 'जारी रखिए', nextShloka: ['अगला', ' श्लोक'], tenQuestions: `${TEN} प्रश्न`, goQuiz: 'प्रश्नोत्तरी खेलिए',
      waitNext: (s) => `अगला: ${s} से.`, waitTen: (s) => `प्रश्न: ${s} से.`, waitQuiz: (s) => `प्रश्नोत्तरी: ${s} से.`,
      waitHelp: 'इस श्लोक को सुनिए या थोड़ा समय देकर पढ़िए। फिर अगला खुलेगा।', quizOpen: 'इस दीपस्तंभ के सभी दीप जल गए। प्रश्नोत्तरी खुल गई है।',
      noVoice: { en: 'आपके डिवाइस में अंग्रेज़ी आवाज़ नहीं है, इसलिए यह भाग बिना आवाज़ के दिख रहा है। आवाज़ जोड़ने का तरीका सेटिंग में देखिए।', hi: 'आपके डिवाइस में हिंदी आवाज़ नहीं है, इसलिए यह भाग बिना आवाज़ के दिख रहा है। आवाज़ जोड़ने का तरीका सेटिंग में देखिए।' },
      showTranslation: 'श्रील प्रभुपाद का अंग्रेज़ी अनुवाद देखिए', hideTranslation: 'श्रील प्रभुपाद का अंग्रेज़ी अनुवाद छिपाइए', translation: (ref) => `भगवद्गीता यथारूप ${dash(ref)}, Vedabase पर`,
      closeTranslation: 'अनुवाद छिपाइए', translationHelp: 'नीचे Translation तक जाइए। कुछ नहीं दिख रहा? इसके लिए इंटरनेट चाहिए।', openVedabase: 'Vedabase पर खोलिए',

      share: 'साझा कीजिए', shareShloka: 'यह श्लोक साझा कीजिए', gita: (ref) => `भगवद्गीता ${dash(ref)}`, playHere: 'गीता यात्रा, पूरी गीता का खेल:',
      sharePass: (n, title, k) => `मैंने गीता यात्रा का स्तर ${n}, “${title}”, ${FULL} में से ${k} सही उत्तर देकर उत्तीर्ण किया।`, shareAll: 'मैंने गीता यात्रा में भगवद्गीता के सभी 700 श्लोक सुन लिए हैं।',
      copied: 'कॉपी हो गया। अब इसे किसी भी संदेश में चिपकाइए।', notCopied: 'इस ब्राउज़र ने कॉपी करने नहीं दिया।',

      quizTitle: 'मछली की आँख पर निशाना', firstArrow: 'पहला बाण चलाइए', stages: ['सरल', 'मध्यम', 'कठिन'],
      quizLead: (n) => `अर्जुन को केवल मछली की आँख दिखती थी। आपके पास ${FULL} बाण हैं। ${n < 18 ? `स्तर ${n + 1} खोलने` : 'यात्रा पूरी करने'} के लिए ${PASS} सही उत्तर दीजिए।`,
      quizHow: 'पाँच सही उत्तर आपको सरल से मध्यम में ले जाते हैं, और पाँच और सही उत्तर कठिन में। गलत होने पर अगला प्रश्न उसी स्तर का रहता है। कठिन प्रश्नों के विकल्प लगभग एक जैसे दिखते हैं।',
      quizRule: `परिणाम सभी ${FULL} प्रश्नों के बाद आएगा। ${PASS} से कम उत्तर सही होने पर अध्याय पहले श्लोक से फिर पढ़ना होगा।`,
      arrow: (k) => `बाण ${k} / ${FULL}`, streak: 'लगातार सही', hit: 'निशाना आँख पर लगा।', missed: 'निशाना चूक गया। सही उत्तर:', reached: ['', 'अब मध्यम प्रश्न आरंभ होते हैं।', 'अब कठिन प्रश्न आरंभ होते हैं। हर शब्द ध्यान से पढ़िए।'],
      nextArrow: 'अगला बाण', seeResult: 'परिणाम देखिए', check: 'जाँचिए', clear: 'फिर से', line: 'आपकी पंक्ति', claim: 'दिया गया उत्तर:', known: (name) => `यह ${name} है।`, truth: 'सही उत्तर:',
      score: (k) => `${FULL} में से ${k} बाण आँख पर लगे।`, passed: (n) => (n === 18 ? 'आपने गीता यात्रा पूरी की' : `आपने स्तर ${n} उत्तीर्ण किया`), goLevel: (n) => `स्तर ${n} पर जाइए`, getCertificate: 'प्रमाणपत्र लीजिए', backToMap: 'नक्शे पर लौटिए', seeMap: 'नक्शा देखिए', review: 'इन्हें एक बार फिर सुनिए',
      failed: 'इस बार आप उत्तीर्ण नहीं हुए', need: `उत्तीर्ण होने के लिए ${PASS} चाहिए।`, again: 'ध्यान से फिर पढ़िए', voice: 'न्यूयॉर्क में बोलते हुए श्रील प्रभुपाद, 1966', credit: 'श्रील प्रभुपाद, न्यूयॉर्क का प्रवचन, फ़रवरी 1966।', hearVanipedia: 'Vanipedia पर सुनिए',
      missedRefs: (list) => `छूटे हुए प्रश्न इन श्लोकों से थे: ${list}।`, fromStart: (v) => `श्लोक ${dash(v)} से फिर आरंभ कीजिए`,

      question: (k) => `प्रश्न ${k} / ${TEN}`, three: (list) => `श्लोक ${list}`, aim: `${LOTUS} सही उत्तर देकर एक कमल जीतिए।`, right: 'सही।', wrong: 'सही नहीं। सही उत्तर:', nextQuestion: 'अगला प्रश्न',
      ten: (k) => `${TEN} में से ${k} सही`, lotus: 'आपने एक कमल जीता।', hasLotus: 'यह कमल आप पहले ही जीत चुके हैं।', noLotus: `${LOTUS} सही उत्तरों पर एक कमल मिलता है। फिर कोशिश करने के लिए दीपों की पंक्ति में इसकी कली दबाइए।`, hearOnce: 'ये तीनों श्लोक एक बार फिर सुनिए, फिर आगे बढ़िए।',
      goOn: (v) => `श्लोक ${dash(v)} पर चलिए`, toQuiz: 'अध्याय की प्रश्नोत्तरी खेलिए', hearThree: 'ये तीनों श्लोक फिर सुनिए', skip: 'छोड़िए',

      certifies: 'प्रमाणित किया जाता है कि', seeker: 'गीता के एक साधक', certName: 'प्रमाणपत्र पर नाम', print: 'प्रिंट कीजिए या PDF बनाइए',
      certText: (k) => `ने भगवद्गीता के सभी 700 श्लोक सुने और उसके अठारह अध्यायों की प्रश्नोत्तरी उत्तीर्ण की${k ? `, जिसमें ${18 * FULL} में से ${k} बाण निशाने पर लगे` : ''}।`,

      voiceOn: 'बोलकर सुनाइए', auto: 'अगले श्लोक पर अपने-आप बढ़िए', roman: 'श्लोक को रोमन अक्षरों में भी दिखाइए', sounds: 'घंटी, धनुष और शंख की ध्वनि', short: `हर तीन श्लोकों के बाद ${TEN} प्रश्न`,
      size: 'अक्षरों का आकार', sizes: ['सामान्य', 'बड़ा', 'बहुत बड़ा'], speed: 'बोलने की गति', volume: 'वॉल्यूम', voices: { sa: 'श्लोक की आवाज़', en: 'अंग्रेज़ी आवाज़', hi: 'हिंदी आवाज़' },
      noVoiceHelp: { en: 'इस डिवाइस में अंग्रेज़ी आवाज़ नहीं है, इसलिए सारांश बिना आवाज़ के चलता है।', hi: 'इस डिवाइस में हिंदी आवाज़ नहीं है, इसलिए श्लोक और हिंदी व्याख्या बिना आवाज़ के चलते हैं। इंटरनेट से जुड़े कंप्यूटर पर Chrome या Microsoft Edge में हिंदी आवाज़ मिलती है। आप डिवाइस की सेटिंग में, text-to-speech के अंतर्गत भी हिंदी जोड़ सकते हैं।' },
      install: 'ऐप की तरह इंस्टॉल कीजिए', erase: 'मेरी प्रगति मिटाइए', eraseSure: 'सब मिटाने के लिए फिर दबाइए', erased: 'आपकी प्रगति मिटा दी गई है।',

      aboutText: (vedabase, vanipedia) => [
        'गीता यात्रा में भगवद्गीता के सभी 700 श्लोक हैं। श्लोकों की संख्या, उनके समूह और उनका भाव कृष्णकृपामूर्ति ए. सी. भक्तिवेदांत स्वामी प्रभुपाद की <cite>भगवद्गीता यथारूप</cite> के अनुसार हैं।',
        `अंग्रेज़ी के संक्षिप्त अर्थ, हिंदी व्याख्याएँ और प्रश्न इस खेल के लिए लिखे गए हैं। ये सारांश हैं, उनका अनुवाद नहीं। उनके मूल शब्द और तात्पर्य ${vedabase} पर पढ़ने के लिए किसी भी श्लोक के नीचे “श्रील प्रभुपाद का अंग्रेज़ी अनुवाद देखिए” दबाइए।`,
        `प्रश्नोत्तरी में उत्तीर्ण न होने पर आप 1966 के एक प्रवचन में स्वयं श्रील प्रभुपाद को सुनते हैं। यह रिकॉर्डिंग ${vanipedia} के YouTube चैनल से चलती है।`,
        'एक बार खोलने के बाद यह खेल बिना इंटरनेट के भी चलता है। इसे फ़ोन पर रखने के लिए ब्राउज़र के मेन्यू में “Install app” या “Add to Home Screen” चुनिए।',
        'आपकी प्रगति केवल इसी ब्राउज़र में रहती है। यह एक स्वतंत्र अध्ययन परियोजना है और इसका भक्तिवेदांत बुक ट्रस्ट, Vedabase या Vanipedia से कोई संबंध नहीं है।',
      ],
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = GITA.words;
})(typeof window !== 'undefined' ? window : globalThis);
