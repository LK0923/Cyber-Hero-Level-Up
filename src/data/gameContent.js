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

const generatedAssets = {
  ...import.meta.glob('../../assets/generated/characters/*_alpha.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  ...import.meta.glob('../../assets/generated/characters/damage/*_alpha.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  ...import.meta.glob('../../assets/generated/bosses/*_alpha.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  ...import.meta.glob('../../assets/generated/cards/card_*_v1.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
};

const generatedArt = (path) => generatedAssets[`../../assets/generated/${path}`];

const maleHeroArt = generatedArt('characters/hero_male_idle_v1_alpha.png');
const maleAttackArt = generatedArt('characters/hero_male_attack_v1_alpha.png');
const maleSuccessArt = generatedArt('characters/hero_male_success_v1_alpha.png');
const maleFailureArt = generatedArt('characters/hero_male_failure_v1_alpha.png');
const femaleHeroArt = generatedArt('characters/hero_female_idle_v1_alpha.png');
const femaleAttackArt = generatedArt('characters/hero_female_attack_v1_alpha.png');
const femaleSuccessArt = generatedArt('characters/hero_female_success_v1_alpha.png');
const femaleFailureArt = generatedArt('characters/hero_female_failure_v1_alpha.png');

const heroDamageArt = (heroId, stage) =>
  generatedArt(`characters/damage/hero_${heroId}_damage_stage_${stage}_v1_alpha.png`);

const heroDamageArts = (heroId, fallbackArt, failureArt) =>
  Array.from({ length: 5 }, (_, stage) => heroDamageArt(heroId, stage) || (stage === 4 ? failureArt : fallbackArt));

const skillCardArt = (stage) => ({
  male: generatedArt(`cards/card_${String(stage).padStart(2, '0')}_male_v1.png`),
  female: generatedArt(`cards/card_${String(stage).padStart(2, '0')}_female_v1.png`),
});

const bossArt = {
  1: {
    idle: generatedArt('bosses/boss_01_phishing_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_01_phishing_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_01_phishing_defeated_v1_alpha.png'),
  },
  2: {
    idle: generatedArt('bosses/boss_02_password_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_02_password_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_02_password_defeated_v1_alpha.png'),
  },
  3: {
    idle: generatedArt('bosses/boss_03_usb_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_03_usb_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_03_usb_defeated_v1_alpha.png'),
  },
  4: {
    idle: generatedArt('bosses/boss_04_fake_it_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_04_fake_it_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_04_fake_it_defeated_v1_alpha.png'),
  },
  5: {
    idle: generatedArt('bosses/boss_05_ransomware_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_05_ransomware_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_05_ransomware_defeated_v1_alpha.png'),
  },
  6: {
    idle: generatedArt('bosses/boss_06_qr_scam_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_06_qr_scam_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_06_qr_scam_defeated_v1_alpha.png'),
  },
  7: {
    idle: generatedArt('bosses/boss_07_patch_delay_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_07_patch_delay_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_07_patch_delay_defeated_v1_alpha.png'),
  },
  8: {
    idle: generatedArt('bosses/boss_08_permission_abuse_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_08_permission_abuse_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_08_permission_abuse_defeated_v1_alpha.png'),
  },
  9: {
    idle: generatedArt('bosses/boss_09_cloud_leak_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_09_cloud_leak_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_09_cloud_leak_defeated_v1_alpha.png'),
  },
  10: {
    idle: generatedArt('bosses/boss_10_dark_ransom_idle_v1_alpha.png'),
    attack: generatedArt('bosses/boss_10_dark_ransom_attack_v1_alpha.png'),
    defeated: generatedArt('bosses/boss_10_dark_ransom_defeated_v1_alpha.png'),
  },
};

export function getGameContent(locale) {
  const content = contents[locale] || contentZh;

  const heroes = {
    male: {
      id: 'male',
      name: content.heroes.find((hero) => hero.id === 'male')?.name || '男勇者',
      title: locale === 'en' ? 'Firewall Heavy Swordsman' : (locale === 'th' ? 'อัศวินดาบใหญ่ไฟร์วอลล์' : (locale === 'id' ? 'Ksatria Pedang Raksasa Firewall' : '防火牆重劍士')),
      style: content.heroes.find((hero) => hero.id === 'male')?.style || '熱血、防禦、近戰爆發',
      weapon: content.heroes.find((hero) => hero.id === 'male')?.weapon || '巨劍、防火牆盾、藍色能量斬',
      art: maleHeroArt,
      attackArt: maleAttackArt,
      cardArt: generatedArt('cards/card_01_male_v1.png'),
      successArt: maleSuccessArt,
      failureArt: maleFailureArt,
      damageArts: heroDamageArts('male', maleHeroArt, maleFailureArt),
      cropClass: 'asset-contain',
      cardCropClass: 'asset-contain',
      accent: '#2477ff',
    },
    female: {
      id: 'female',
      name: content.heroes.find((hero) => hero.id === 'female')?.name || '女勇者',
      title: locale === 'en' ? 'Cybersecurity Barrier Mage' : (locale === 'th' ? 'จอมเวทบาเรียไซเบอร์' : (locale === 'id' ? 'Penyihir Pelindung Siber' : '資安結界魔法師')),
      style: content.heroes.find((hero) => hero.id === 'female')?.style || '華麗、靈巧、魔法守護',
      weapon: content.heroes.find((hero) => hero.id === 'female')?.weapon || '魔杖、結界弓、紫粉淨化術',
      art: femaleHeroArt,
      attackArt: femaleAttackArt,
      cardArt: generatedArt('cards/card_01_female_v1.png'),
      successArt: femaleSuccessArt,
      failureArt: femaleFailureArt,
      damageArts: heroDamageArts('female', femaleHeroArt, femaleFailureArt),
      cropClass: 'asset-contain',
      cardCropClass: 'asset-contain',
      accent: '#c05cff',
    },
  };

  const storyBeats = locale === 'en'
    ? [
        'The Dark Ransom Legion has invaded the corporate world, scattering phishing mails, weak passwords, and fake QR Codes.',
        'You have been chosen as the Cyber Hero and must level up your gear through cybersecurity knowledge.',
        'Defeat 10 quirky security Bosses to guard company data and the trust of your colleagues.',
      ]
    : (locale === 'th'
    ? [
        'กองทัพแรนซัมแวร์ทมิฬบุกยึดโลกขององค์กร ปล่อยเมลฟิชชิ่ง รหัสผ่านที่อ่อนแอ และคิวอาร์โค้ดปลอมกระจายไปทั่ว',
        'คุณคือผู้ถูกเลือกให้เป็นอัศวินไซเบอร์ ต้องใช้ความรู้ความปลอดภัยไซเบอร์ในการอัปเกรดอุปกรณ์',
        'ปราบ 10 บอสสุดกวน เพื่อปกป้องข้อมูลของบริษัทและความไว้วางใจของเพื่อนร่วมงาน',
      ]
    : (locale === 'id'
    ? [
        'Pasukan Tebusan Kegelapan telah menyerang dunia perusahaan, menyebarkan email phishing, kata sandi lemah, dan kode QR palsu.',
        'Anda terpilih sebagai Ksatria Siber dan harus meningkatkan level zirah Anda melalui pengetahuan keamanan siber.',
        'Kalahkan 10 Boss keamanan siber yang aneh untuk melindungi data perusahaan dan kepercayaan rekan kerja.',
      ]
    : [
        '暗黑勒索軍團入侵企業世界，釣魚信、弱密碼與假 QR Code 到處亂竄。',
        '你被選為企業勇者，必須靠資安知識讓裝備持續升級。',
        '擊敗 10 位搞怪資安 Boss，守住公司資料與同事的信任。',
      ]));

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
      art: bossArt[order].idle,
      attackArt: bossArt[order].attack,
      defeatedArt: bossArt[order].defeated,
      cropClass: 'asset-contain',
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
    visual: locale === 'en'
      ? (index === 0 ? 'Clean' : (index === 1 ? 'Dirt layer' : (index === 2 ? 'Dirt & crack' : (index === 3 ? 'Crack & char' : 'Smoke & fail'))))
      : (locale === 'th'
      ? (index === 0 ? 'สะอาด' : (index === 1 ? 'คราบสกปรก' : (index === 2 ? 'คราบ + รอยร้าว' : (index === 3 ? 'รอยร้าว + รอยไหม้' : 'ควัน + ล้มเหลว'))))
      : (locale === 'id'
      ? (index === 0 ? 'Bersih' : (index === 1 ? 'Lapisan kotor' : (index === 2 ? 'Kotor & retak' : (index === 3 ? 'Retak & hangus' : 'Asap & gagal'))))
      : (index === 0 ? '正式乾淨圖' : (index === 1 ? '髒污圖層' : (index === 2 ? '髒污 + 裂痕' : (index === 3 ? '裂痕 + 焦黑' : '煙霧 + 失敗圖')))))),
  }));

  return { heroes, levels, storyBeats, uiCopy: content.uiCopy, damageStates };
}

export const mockLeaderboard = [
  { rank: 1, nickname: '補丁王', score: 100, duration: '04:58', hero: '女勇者' },
  { rank: 2, nickname: '不點連結', score: 90, duration: '05:12', hero: '男勇者' },
  { rank: 3, nickname: 'MFA小隊長', score: 90, duration: '05:46', hero: '女勇者' },
  { rank: 4, nickname: '鎖頭騎士', score: 80, duration: '06:03', hero: '男勇者' },
];

