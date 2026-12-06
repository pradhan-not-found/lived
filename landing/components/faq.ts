import { ANDROID_URL } from './Brand';

/**
 * One source for the FAQ: the /faq page, its structured data and llms.txt all read from here,
 * so what people see and what search and AI engines read is always the same.
 * Answers lead with the direct answer in the first sentence.
 */
export type QA = { id: string; q: string; a: string };

export const FAQ: QA[] = [
  {
    id: 'what-is-lived',
    q: 'What is Lived?',
    a: 'Lived is a free, minimal app that shows your day, month, year and life as a grid of dots. White dots are time you have already lived and dark dots are time still ahead, so you can see at a glance how much has passed and how much is left.',
  },
  {
    id: 'minimal',
    q: 'Is Lived a minimal app?',
    a: 'Yes. Lived is a minimalist app designed in black and white, with one idea on screen: your time as dots. It has no feeds, no streaks and no clutter, and its widgets are just as minimal.',
  },
  {
    id: 'is-lived-free',
    q: 'Is Lived free?',
    a: 'Yes. Lived is completely free, with no ads, no subscriptions and no in-app purchases.',
  },
  {
    id: 'views',
    q: 'What can I see in Lived?',
    a: 'Lived has four views. Day shows the hours of today, Month shows the days of this month, Year shows one dot for every day of the year, and Life shows one dot for every month of your life. Each view shows progress as a percentage or as time left.',
  },
  {
    id: 'life-view',
    q: 'How does the Life view work?',
    a: 'The Life view shows one dot for every month of your life, from your birthday to the lifespan you choose, which is 80 years by default. White dots are months you have already lived.',
  },
  {
    id: 'dates',
    q: 'Can I see which date a dot stands for?',
    a: 'Yes. Touch, drag or hover across the grid to see the exact date of any dot, such as "Saturday, 4 July", and how long ago it was.',
  },
  {
    id: 'widgets',
    q: 'Does Lived have widgets?',
    a: 'Yes. On Android, Lived has a resizable Home Screen widget that shows your day, month, year or life as dots and updates on its own. The iPhone version will also have Lock Screen widgets.',
  },
  {
    id: 'phones',
    q: 'Which phones does Lived work on?',
    a: 'Lived works on Android 7.0 or later. An iPhone version is coming soon.',
  },
  {
    id: 'install',
    q: 'How do I install Lived on Android?',
    a: 'Open lived.florii.art on your Android phone and tap Download for Android. Open the downloaded file and tap Install. Android asks you to confirm any app installed outside the Play Store; that is expected.',
  },
  {
    id: 'privacy',
    q: 'Does Lived collect my data?',
    a: 'No. Lived has no account, no sign-in, no analytics and no tracking. Your birthday and settings are stored only on your phone and never leave it.',
  },
  {
    id: 'appearance',
    q: 'Does Lived have a dark mode?',
    a: 'Yes. Lived can follow your system appearance or stay in light or dark mode.',
  },
];

export const DOWNLOAD_URL = ANDROID_URL;
