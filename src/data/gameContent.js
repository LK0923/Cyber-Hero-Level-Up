import {incidentLevel} from './incidents.js';
import {incidentBank} from '../../functions/banks.mjs';
import contentZh from './content.zh-TW.json';
import contentEn from './content.en.json';
import contentTh from './content.th.json';
import contentId from './content.id.json';

const contents = {
  'zh-TW': contentZh,
  'zh-Hant': contentZh,
  'en': contentEn,
  'th': contentTh,
  'id': contentId,
};

const cards = import.meta.glob('../../assets/generated/cards/card_*_v1.png', {
  eager: true, query: '?url', import: 'default',
});
const generatedArt = path => cards[`../../assets/generated/${path}`];

// Each atlas contains four complete poses, left-to-right, top-to-bottom.
const sheets = import.meta.glob('../../assets/generated/forge/forge-*.webp', {
  eager: true, query: '?url', import: 'default',
});
const sheet = id => sheets[`../../assets/generated/forge/forge-${id}.webp`];
function heroArt(id) {
  const packs = { idle: sheet(id + '-idle') };
  for (let rank = 1; rank <= 4; rank++) {
    for (const kind of ['moves', 'wear']) {
      const key = rank + '-' + kind;
      packs[key] = sheet(id + '-' + key);
    }
  }
  return packs;
}

const skillCardArt = (stage) => ({
  male: generatedArt(`cards/card_${String(stage).padStart(2, '0')}_male_v1.png`),
  female: generatedArt(`cards/card_${String(stage).padStart(2, '0')}_female_v1.png`),
});

export function getGameContent(locale, bank) {
  const content = contents[locale] || contentZh;

  const heroes = {
    male: {
      id: 'male',
      name: content.heroes.find((hero) => hero.id === 'male')?.name || '男勇者',
      title: locale === 'en' ? 'Firewall Heavy Swordsman' : (locale === 'th' ? 'อัศวินดาบใหญ่ไฟร์วอลล์' : (locale === 'id' ? 'Ksatria Pedang Raksasa Firewall' : '防火牆重劍士')),
      style: content.heroes.find((hero) => hero.id === 'male')?.style || '熱血、防禦、近戰爆發',
      weapon: content.heroes.find((hero) => hero.id === 'male')?.weapon || '巨劍、防火牆盾、藍色能量斬',
      packs: heroArt('male'),
      accent: '#2477ff',
    },
    female: {
      id: 'female',
      name: content.heroes.find((hero) => hero.id === 'female')?.name || '女勇者',
      title: locale === 'en' ? 'Cybersecurity Barrier Mage' : (locale === 'th' ? 'จอมเวทบาเรียไซเบอร์' : (locale === 'id' ? 'Penyihir Pelindung Siber' : '資安結界魔法師')),
      style: content.heroes.find((hero) => hero.id === 'female')?.style || '華麗、靈巧、魔法守護',
      weapon: content.heroes.find((hero) => hero.id === 'female')?.weapon || '魔杖、結界弓、紫粉淨化術',
      packs: heroArt('female'),
      accent: '#c05cff',
    },
  };

  const levels = content.stages.map((stage) => {
    const order = stage.order;
    const correctIndex = stage.options.findIndex((option) => option.isCorrect);

    return {
      id: order,
      key: stage.id,
      bossKey: stage.boss.id,
      boss: stage.boss.name,
      topic: stage.topic,
      title: stage.title,
      bossLine: stage.boss.introLine,
      attackLine: stage.boss.attackLine,
      defeatedLine: stage.boss.defeatedLine,
      isFinalBoss: order === 10,
      art: sheet('boss' + order),
      question: stage.question,
      options: stage.options.map((option) => option.text),
      optionIds: stage.options.map((option) => option.id),
      optionFeedback: stage.options.map((option) => option.feedback),
      answerIndex: correctIndex,
      explanation: stage.explanation,
      card: {
        key: stage.skillCard.id,
        name: stage.skillCard.name,
        rarity: stage.skillCard.rarity,
        concept: stage.skillCard.securityPoint,
        effect: stage.skillCard.effect,
        artByHero: skillCardArt(order),
      },
    };
  });

  const damageStates = (content.damageStates || []).map((state, index) => ({
    stage: index,
    label: state.label,
    detail: state.line,
    minWrong: state.minWrong,
    maxWrong: state.maxWrong,
  }));

  return { heroes, levels: bank===incidentBank ? levels.map(level=>incidentLevel(locale,level)) : levels, uiCopy: content.uiCopy, damageStates };
}
