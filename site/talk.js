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
export const ASK = { man: { ask1: ['hm_omega', 'भाई, मुझे मंदिर तक छोड़ दोगे?', 'Brother, will you drop me at the temple?'] }, woman: { ask2: ['hf_beta', 'भैया, मुझे मंदिर तक छोड़ दोगे?', 'Brother, will you drop me at the temple?'] } };
export const THANKS = { man: { thanks1: ['hm_omega', 'बहुत बहुत धन्यवाद भाई! भगवान भला करे।', 'Thank you so much, brother! God bless you.'] }, woman: { thanks2: ['hf_beta', 'बहुत बहुत धन्यवाद भैया! खुश रहो।', 'Thank you so much, brother! Stay happy.'] } };

// one of the lines in a group, as { sound, hindi, english }
export const say = (group, kind, rnd = Math.random) => { const all = Object.entries(group[kind]), [sound, [, hindi, english]] = all[Math.floor(rnd() * all.length)]; return { sound, hindi, english }; };
// the nearest person within reach who is free to talk
export const nearest = (list, me, reach) => { let best = null, far = reach; for (const a of list) { if (a.kind !== 'man' && a.kind !== 'woman' || a.run > 0) continue; const d = Math.hypot(a.x - me.x, a.y - me.y); if (d < far) { best = a; far = d; } } return best; };
