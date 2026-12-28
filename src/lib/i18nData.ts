export type Locale = 'en' | 'fil' | 'war';

export const LOCALES: readonly Locale[] = ['en', 'fil', 'war'];

export const LOCALE_STORAGE_KEY = 'amaranth:locale';

export const LOCALE_SHORT: Record<Locale, string> = {
  en: 'EN',
  fil: 'FIL',
  war: 'WAR',
};

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  fil: 'Filipino',
  war: 'Waray',
};

export const LOCALE_HTML_LANG: Record<Locale, string> = {
  en: 'en',
  fil: 'tl',
  war: 'war',
};

export const MESSAGES = {
  en: {
    submitStory: 'Submit a Story',
    logIn: 'Log in',
    staffLogin: 'Staff login',
    staffLogIn: 'Staff log in',
    search: 'Search',
    sections: 'Sections',
    thePublication: 'The Publication',
    follow: 'Follow',
    share: 'Share',
    gotNewsTip: 'Got a news tip?',
    newsTipBody: 'Tell us what’s happening on campus. You can stay anonymous.',
    sendTip: 'Send a tip',
    moreFrom: 'More from',
    rssFeed: 'RSS Feed',
    newsletter: 'Newsletter',
    editorialPolicy: 'Editorial Policy',
    terms: 'Terms',
    privacy: 'Privacy',
    notPublished: 'Not published',
    published: 'Published',
    updated: 'Updated',
  },
  fil: {
    submitStory: 'Magpasa ng Balita',
    logIn: 'Mag-log in',
    staffLogin: 'Login ng staff',
    staffLogIn: 'Mag-log in bilang staff',
    search: 'Maghanap',
    sections: 'Mga Seksyon',
    thePublication: 'Ang Publikasyon',
    follow: 'Sundan',
    share: 'Ibahagi',
    gotNewsTip: 'May tip ka ba sa balita?',
    newsTipBody: 'Ikuwento sa amin ang nangyayari sa kampus. Maaari kang manatiling anonymous.',
    sendTip: 'Magpadala ng tip',
    moreFrom: 'Higit pa mula sa',
    rssFeed: 'RSS Feed',
    newsletter: 'Newsletter',
    editorialPolicy: 'Patakarang Editoryal',
    terms: 'Mga Tuntunin',
    privacy: 'Pagkapribado',
    notPublished: 'Hindi pa nailalathala',
    published: 'Nailathala',
    updated: 'Na-update',
  },
  war: {
    submitStory: 'Magpasa hin Sumat',
    logIn: 'Sulod',
    staffLogin: 'Login han staff',
    staffLogIn: 'Sulod komo staff',
    search: 'Pamiling',
    sections: 'Mga Seksyon',
    thePublication: 'An Publikasyon',
    follow: 'Sunda',
    share: 'Ipaangbit',
    gotNewsTip: 'Mayda ka tip hin balita?',
    newsTipBody: 'Isumat ha amon an nahitatabo ha kampus. Pwede ka magpabilin nga diri magpapakilala.',
    sendTip: 'Magpadara hin tip',
    moreFrom: 'Mas damo tikang ha',
    rssFeed: 'RSS Feed',
    newsletter: 'Newsletter',
    editorialPolicy: 'Polisiya ha Editoryal',
    terms: 'Mga Kondisyon',
    privacy: 'Pribasiya',
    notPublished: 'Diri pa nabalikwad',
    published: 'Ginpahayag',
    updated: 'Ginbag-o',
  },
} as const;

export type MessageKey = keyof (typeof MESSAGES)['en'];

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'fil' || value === 'war';
}

export function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : 'en';
  } catch {
    return 'en';
  }
}

export function translate(locale: Locale, key: MessageKey): string {
  return MESSAGES[locale][key] ?? MESSAGES.en[key];
}
