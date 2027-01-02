// What people say when spoken to. Lines named hr have no voice of their own yet: the speaker calls out Ram Ram and the words are read. sounds.py reads the voice and the Hindi from here, so what is heard and what is read stay the same. No graphics here: test.mjs runs it in Node.
export const LINES = {
  man: {
    talk1: ['hm_psi', 'राम राम जी! ब्रह्म सरोवर में आपका स्वागत है।', 'Ram Ram! Welcome to Brahma Sarovar.'],
    talk2: ['hm_omega', 'शाम की आरती ज़रूर देखना, बहुत सुंदर होती है।', 'Do see the evening aarti. It is beautiful.'],
    talk3: ['hm_psi', 'कुरुक्षेत्र में ही श्री कृष्ण ने अर्जुन को गीता सुनाई थी।', 'It was here in Kurukshetra that Shri Krishna told Arjun the Gita.'],
    hr1: ['hm_omega', 'राम राम भाई! के हाल सै? घणे दिनां मैं दिख्या।', 'Ram Ram, brother! How are you? I have not seen you in ages.'],
    hr2: ['hm_psi', 'रै भाई, गाड्डी तो घणी सुथरी सै तेरी!', 'Brother, that is a really fine ride you have!'],
    hr3: ['hm_omega', 'देसां मैं देस हरियाणा, जित दूध दही का खाणा!', 'Of all lands, Haryana: where the food is milk and curd!'],
    hr4: ['hm_psi', 'कड़ै जावै सै भाई? घड़ी दो घड़ी बैठ ले, बतळावांगे।', 'Where are you off to, brother? Sit a while and we will chat.'],
    hr5: ['hm_omega', 'चाल भाई, एक गिलास ठंडी लस्सी हो ज्या!', 'Come on, brother, let us have a glass of cold lassi!'],
    hr6: ['hm_psi', 'म्हारे कुरुक्षेत्र बरगी जगहां और कितै कोनी।', 'There is nowhere else like our Kurukshetra.'],
    hr7: ['hm_omega', 'ताऊ न्यूँ कह्या करै, धीरे चालोगे तो सुख पाओगे।', 'Uncle always says: go gently and you will be happy.'],
    hr8: ['hm_psi', 'खेत मैं गेहूँ खड़्या सै, इबकै फसल घणी बढ़िया होगी।', 'The wheat is standing in the fields. It will be a fine crop this time.'],
  },
  woman: {
    talk4: ['hf_beta', 'मैं यहाँ रोज़ दीया जलाने आती हूँ।', 'I come here every day to light a diya.'],
    talk5: ['hf_alpha', 'सूर्य ग्रहण पर यहाँ लाखों लोग स्नान करने आते हैं।', 'Lakhs of people come to bathe here at a solar eclipse.'],
    talk6: ['hf_beta', 'गीता महोत्सव में ज़रूर आना, बहुत रौनक होती है।', 'Do come to the Gita Mahotsav. It is so lively.'],
    hr9: ['hf_beta', 'राम राम बेटा! घरां सब राज़ी खुशी सैं?', 'Ram Ram, child! Is everyone well at home?'],
    hr10: ['hf_alpha', 'बेटा, रोटी खा कै जाइए। सरसों का साग बण्या सै।', 'Eat before you go, child. There is mustard saag today.'],
    hr11: ['hf_beta', 'मेळे मैं घणी भीड़ सै, संभळ कै चालिए।', 'The fair is very crowded. Go carefully.'],
    hr12: ['hf_alpha', 'मन्नै तो आरती मैं घणा आनंद आवै सै।', 'The aarti gives me such joy.'],
    hr13: ['hf_beta', 'मेरी छोरी भी पुलिस मैं भरती होवैगी, देख लिए!', 'My daughter will join the police too, just you see!'],
    hr14: ['hf_alpha', 'हाय राम! कितणा तेज चलावै सै तूँ!', 'Hai Ram! How fast you drive!'],
    hr15: ['hf_beta', 'चूरमा बणाया सै, थोड़ा सा चाख ले।', 'I have made churma. Try a little.'],
  },
};
// Haryana Police, in Haryanvi: cop over the loudspeaker, bust when they have caught up, free as they let you go. The first of each line is the voice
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
  free: { free1: ['hm_omega', 'जा भाई, इब आराम तै चलाइए। अर हेलमेट पहर कै!', 'Off you go, brother. Ride gently now, and wear a helmet!'] },
  lost: { lost1: ['hm_omega', 'छोरा तो हाथ तै लिकड़ ग्या!', 'The lad has slipped through our fingers!'] },
  police: {
    beat1: ['hm_omega', 'राम राम भाई! के हाल सै? बाइक धीरे चलाइयो।', 'Ram Ram, brother! How are things? Ride slowly.'],
    beat2: ['hm_omega', 'म्हारा कुरुक्षेत्र धर्म नगरी सै। नियम तै चालो।', 'Our Kurukshetra is a holy city. Keep to the rules.'],
    hr16: ['hm_omega', 'भाई, कागज पूरे सैं ना? हेलमेट भूलिए मत।', 'Brother, are your papers in order? Do not forget your helmet.'],
    hr17: ['hm_psi', 'इतणी जल्दी के सै? मंदिर कितै भाजदा कोनी!', 'What is the hurry? The temple is not running away!'],
    hr18: ['hm_omega', 'कोई दिक्कत हो तो 112 पै फोन करिए।', 'If there is any trouble, ring 112.'],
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

// one of the lines in a group, as { sound, hindi, english }, and not the one just heard
const heard = {};
export const say = (group, kind, rnd = Math.random) => { const every = Object.entries(group[kind]), all = every.length > 1 ? every.filter(([k]) => k !== heard[kind]) : every, [name, [, hindi, english]] = all[Math.floor(rnd() * all.length)]; heard[kind] = name; return { sound: name.startsWith('hr') ? kind === 'woman' ? 'ram2' : 'ram1' : name, hindi, english }; };
// the nearest person within reach who is free to talk
export const nearest = (list, me, reach) => { let best = null, far = reach; for (const a of list) { if (!['man', 'woman', 'police'].includes(a.kind) || a.run > 0) continue; const d = Math.hypot(a.x - me.x, a.y - me.y); if (d < far) { best = a; far = d; } } return best; };
