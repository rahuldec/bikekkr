// What people say when spoken to. sounds.py reads the voice and the Hindi from here, so what is heard and what is read stay the same. No graphics here: test.mjs runs it in Node.
export const LINES = {
  man: {
    talk1: ['hm_psi', 'राम राम जी! ब्रह्म सरोवर में आपका स्वागत है।', 'Ram Ram! Welcome to Brahma Sarovar.'],
    talk2: ['hm_omega', 'शाम की आरती ज़रूर देखना, बहुत सुंदर होती है।', 'Do see the evening aarti. It is beautiful.'],
    talk3: ['hm_psi', 'कुरुक्षेत्र में ही श्री कृष्ण ने अर्जुन को गीता सुनाई थी।', 'It was here in Kurukshetra that Shri Krishna told Arjun the Gita.'],
  },
  woman: {
    talk4: ['hf_beta', 'मैं यहाँ रोज़ दीया जलाने आती हूँ।', 'I come here every day to light a diya.'],
    talk5: ['hf_alpha', 'सूर्य ग्रहण पर यहाँ लाखों लोग स्नान करने आते हैं।', 'Lakhs of people come to bathe here at a solar eclipse.'],
    talk6: ['hf_beta', 'गीता महोत्सव में ज़रूर आना, बहुत रौनक होती है।', 'Do come to the Gita Mahotsav. It is so lively.'],
  },
};
// Haryana Police, in Haryanvi: cop over the loudspeaker, bust when they have you, plea is the rider's answer. The first of each line is the voice
export const COPS = {
  chase: {
    cop1: ['hm_omega', 'रै छोरे! बाइक रोक ले!', 'Oi, lad! Stop that bike!'],
    cop2: ['hm_omega', 'घणा तेज चाल रह्या सै। रुक जा!', 'You are going much too fast. Stop!'],
    cop3: ['hm_omega', 'भाज कै कित जावैगा? हरियाणा पुलिस सै या!', 'Where will you run? This is Haryana Police!'],
    cop4: ['hm_omega', 'रै रुक ज्या, ना तो मोटा चालान कटैगा!', 'Stop now, or it will be a big fine!'],
  },
  bust: {
    bust1: ['hm_omega', 'आ ग्या काबू मैं! घणी हवा मैं उड़ै था के?', 'Got you! Thought you were flying, did you?'],
    bust2: ['hm_omega', 'रै ताऊ के ब्याह मैं जावै था के, इतणा तेज?', 'Off to your uncle\'s wedding, were you, at that speed?'],
  },
  plea: { plea1: ['hm_psi', 'माफ़ कर द्यो साहब! आगे तै कोनी करूँ।', 'Forgive me, sir! I will not do it again.'] },
  fine: { fine1: ['hm_omega', 'चाल थाणे! चालान कटैगा तेरा।', 'Come along to the station! You are getting a fine.'] },
  free: { free1: ['hm_omega', 'जा भाई, इब आराम तै चलाइए। अर हेलमेट पहर कै!', 'Off you go, brother. Ride gently now, and wear a helmet!'] },
  lost: { lost1: ['hm_omega', 'छोरा तो हाथ तै लिकड़ ग्या!', 'The lad has slipped through our fingers!'] },
  police: {
    beat1: ['hm_omega', 'राम राम भाई! के हाल सै? बाइक धीरे चलाइयो।', 'Ram Ram, brother! How are things? Ride slowly.'],
    beat2: ['hm_omega', 'म्हारा कुरुक्षेत्र धर्म नगरी सै। नियम तै चालो।', 'Our Kurukshetra is a holy city. Keep to the rules.'],
  },
};
export const ASK = { man: { ask1: ['hm_omega', 'भाई, मुझे मंदिर तक छोड़ दोगे?', 'Brother, will you drop me at the temple?'] }, woman: { ask2: ['hf_beta', 'भैया, मुझे मंदिर तक छोड़ दोगे?', 'Brother, will you drop me at the temple?'] } };
export const THANKS = { man: { thanks1: ['hm_omega', 'बहुत बहुत धन्यवाद भाई! भगवान भला करे।', 'Thank you so much, brother! God bless you.'] }, woman: { thanks2: ['hf_beta', 'बहुत बहुत धन्यवाद भैया! खुश रहो।', 'Thank you so much, brother! Stay happy.'] } };

// The guide: a mission starting, going well or running late, and the boatman on his round. The English is what the screen says; the Hindi is spoken, and shown when the game is in Hindi.
export const GUIDE = {
  go_daan: ['hf_beta', 'पहले फूल वाले से गेंदे के फूल लीजिए, फिर पाँच दीये।', 'Collect marigolds first, then five diyas.'],
  go_lap: ['hf_beta', 'सरोवर का पूरा चक्कर लगाना है। चलिए, शुरू करते हैं!', 'One full lap round the sarovar. Let us begin!'],
  go_savari: ['hf_beta', 'तीन यात्री आपकी राह देख रहे हैं। उन्हें मंदिर तक पहुँचाइए।', 'Three pilgrims are waiting for you. Take them to their temples.'],
  go_prasad: ['hf_beta', 'पाँच मंदिरों से प्रसाद लीजिए और रथ तक पहुँचाइए।', 'Collect prasad from five temples and bring it to the Rath.'],
  hurry: ['hf_beta', 'जल्दी कीजिए! सिर्फ़ तीस सेकंड बचे हैं।', 'Hurry! Only thirty seconds left.'],
  won: ['hf_beta', 'शाबाश! बहुत बढ़िया।', 'Well done!'],
  ahead: ['hf_beta', 'वाह! आपने अपने दोस्त को हरा दिया!', 'You beat your friend!'],
  late: ['hf_beta', 'समय ख़त्म हो गया। एक बार फिर कोशिश कीजिए।', 'Time is up. Try once more.'],
  tour0: ['hm_psi', 'आइए, सरोवर का एक चक्कर लगाते हैं। आराम से बैठिए।', 'Once round the sarovar. Drag to look around.'],
  tour1: ['hm_psi', 'उत्तर घाट से चल रहे हैं। आपके दाहिने हाथ पर आरती स्थल है।', 'Leaving the north ghat. The aarti platform is on your right.'],
  tour2: ['hm_psi', 'यह सर्वेश्वर महादेव मंदिर है। यह अपने अलग टापू पर बना है।', 'Sarveshwar Mahadev temple, on its own island, joined to the ghat by the arched bridge.'],
  tour3: ['hm_psi', 'दाहिने हाथ पर, बीच के टापू पर, श्री कृष्ण और अर्जुन का विशाल रथ है।', 'On your right, the great bronze rath of Krishna and Arjuna, on the middle island.'],
  tour4: ['hm_psi', 'अब हम बीच के टापू का चक्कर लगा रहे हैं। आगे दोनों सरोवरों के बीच की सड़क है।', 'Rounding the middle island. The road between the two tanks is ahead.'],
  tour5: ['hm_psi', 'यह दक्षिण घाट है।', 'The south ghat, with the long arcade behind it.'],
  tour6: ['hm_psi', 'यहाँ हंस आराम करते हैं।', 'Geese rest all along the float line here.'],
  tour7: ['hm_psi', 'यह दक्षिण पूर्व का कोना है। यहाँ से पूरा सरोवर दिखता है।', 'The far south-east corner. The whole sarovar opens up on your left.'],
  tour8: ['hm_psi', 'अब उत्तर घाट के साथ चल रहे हैं। यहाँ फूल और दीये मिलते हैं।', 'Back along the north ghat, past the flower and lamp sellers.'],
  tour9: ['hm_psi', 'घाट बस आने ही वाला है।', 'The jetty is just ahead.'],
  tour10: ['hm_psi', 'लीजिए, हम वापस आ गए। अब आप ख़ुद नाव चलाइए, या उतर जाइए।', 'Back at the jetty. Take the tiller yourself, or step ashore.'],
};

// one of the lines in a group, as { sound, hindi, english }
export const say = (group, kind, rnd = Math.random) => { const all = Object.entries(group[kind]), [sound, [, hindi, english]] = all[Math.floor(rnd() * all.length)]; return { sound, hindi, english }; };
// the nearest person within reach who is free to talk
export const nearest = (list, me, reach) => { let best = null, far = reach; for (const a of list) { if (!['man', 'woman', 'police'].includes(a.kind) || a.run > 0) continue; const d = Math.hypot(a.x - me.x, a.y - me.y); if (d < far) { best = a; far = d; } } return best; };
