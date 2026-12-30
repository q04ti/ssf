/**
 * Language switch (English or Malayalam). English text is the key: t('Log in') returns the
 * Malayalam when it is chosen and the text is in the list below, and the English text otherwise,
 * so a missing translation never shows a blank. Changing language reloads the page, so no
 * component needs to listen for it.
 */
export type Lang = 'en' | 'ml';

const KEY = 'ssf:lang';

export function getLang(): Lang {
  try {
    return window.localStorage.getItem(KEY) === 'ml' ? 'ml' : 'en';
  } catch {
    return 'en';
  }
}

export function setLang(lang: Lang): void {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // Without storage the choice cannot last, so do nothing.
    return;
  }
  window.location.reload();
}

const lang: Lang = typeof window === 'undefined' ? 'en' : getLang();
if (typeof document !== 'undefined') document.documentElement.lang = lang === 'ml' ? 'ml' : 'en';

const ML: Record<string, string> = {
  // Navigation and menu
  'Find Units': 'യൂണിറ്റുകൾ',
  'Create a Unit': 'പുതിയ യൂണിറ്റ്',
  'My Dashboard': 'ഡാഷ്ബോർഡ്',
  'Committee Panel': 'കമ്മിറ്റി',
  'Platform Admin': 'പ്ലാറ്റ്ഫോം അഡ്മിൻ',
  'Log out': 'ലോഗ് ഔട്ട്',
  'Log in': 'ലോഗിൻ',
  'Sign up': 'സൈൻ അപ്പ്',
  Search: 'തിരയുക',
  'Install app': 'ആപ്പ് ഇൻസ്റ്റാൾ',
  'Unit Hub': 'യൂണിറ്റ് ഹബ്',
  'Log in to join programs and earn points.': 'പ്രോഗ്രാമുകളിൽ ചേരാനും പോയിന്റുകൾ നേടാനും ലോഗിൻ ചെയ്യുക.',
  Appearance: 'രൂപം',
  Language: 'ഭാഷ',
  Light: 'ലൈറ്റ്',
  Dark: 'ഡാർക്ക്',
  Auto: 'ഓട്ടോ',
  Menu: 'മെനു',
  More: 'കൂടുതൽ',
  Home: 'ഹോം',
  Programs: 'പ്രോഗ്രാമുകൾ',
  Circulars: 'സർക്കുലറുകൾ',
  Calendar: 'കലണ്ടർ',
  Leaderboard: 'ലീഡർബോർഡ്',
  Members: 'അംഗങ്ങൾ',
  'Unit Admin': 'യൂണിറ്റ് അഡ്മിൻ',
  Cancel: 'റദ്ദാക്കുക',
  Confirm: 'സ്ഥിരീകരിക്കുക',
  Join: 'ചേരുക',
  'Try again': 'വീണ്ടും ശ്രമിക്കുക',
  'Something went wrong': 'എന്തോ പിഴവ് സംഭവിച്ചു',
  Loading: 'ലോഡ് ചെയ്യുന്നു',

  // Sign in and sign up
  Email: 'ഇമെയിൽ',
  'Email address': 'ഇമെയിൽ വിലാസം',
  Password: 'പാസ്‌വേഡ്',
  'Forgot password?': 'പാസ്‌വേഡ് മറന്നോ?',
  'Create an account': 'അക്കൗണ്ട് ഉണ്ടാക്കുക',
  'Full Name': 'പൂർണ്ണ നാമം',
  'Your full name': 'നിങ്ങളുടെ പൂർണ്ണ നാമം',
  'Phone number': 'ഫോൺ നമ്പർ',
  'Confirm password': 'പാസ്‌വേഡ് സ്ഥിരീകരിക്കുക',
  'At least 6 characters': 'കുറഞ്ഞത് 6 അക്ഷരങ്ങൾ',
  'Re-enter your password': 'പാസ്‌വേഡ് വീണ്ടും നൽകുക',
  'Create your account': 'നിങ്ങളുടെ അക്കൗണ്ട് ഉണ്ടാക്കുക',
  'Welcome back': 'സ്വാഗതം',
  'Pick up where your unit left off.': 'നിങ്ങളുടെ യൂണിറ്റ് നിർത്തിയിടത്തുനിന്ന് തുടരാം.',
  'Sign in to RSVP for unit programs, track your points, or manage your unit.':
    'യൂണിറ്റ് പ്രോഗ്രാമുകൾക്ക് RSVP ചെയ്യാനും പോയിന്റുകൾ നോക്കാനും യൂണിറ്റ് നിയന്ത്രിക്കാനും സൈൻ ഇൻ ചെയ്യുക.',
  'Join your local SSF unit or register a new unit hub for your committee.':
    'നിങ്ങളുടെ പ്രാദേശിക എസ്എസ്എഫ് യൂണിറ്റിൽ ചേരുക, അല്ലെങ്കിൽ കമ്മിറ്റിക്കായി പുതിയ യൂണിറ്റ് ഹബ് രജിസ്റ്റർ ചെയ്യുക.',
  'Check your email': 'നിങ്ങളുടെ ഇമെയിൽ പരിശോധിക്കുക',
  'Go to Log in': 'ലോഗിനിലേക്ക് പോകുക',
  'Continue with Google': 'ഗൂഗിൾ ഉപയോഗിച്ച് തുടരുക',

  // Home
  'Sunni Students Federation, Kerala': 'സുന്നി സ്റ്റുഡന്റ്സ് ഫെഡറേഷൻ, കേരള',
  'Browse Units': 'യൂണിറ്റുകൾ കാണുക',
  'Go to My Dashboard': 'എന്റെ ഡാഷ്ബോർഡിലേക്ക്',
  'Active units': 'സജീവ യൂണിറ്റുകൾ',
  'Total members': 'ആകെ അംഗങ്ങൾ',
  'Districts represented': 'പ്രതിനിധീകരിക്കുന്ന ജില്ലകൾ',
  'How unit hubs work': 'യൂണിറ്റ് ഹബ്ബുകൾ എങ്ങനെ പ്രവർത്തിക്കുന്നു',
  'Every SSF unit runs its own independent page. District and division serve only as directory filters.':
    'ഓരോ എസ്എസ്എഫ് യൂണിറ്റിനും സ്വന്തമായ പേജുണ്ട്. ജില്ലയും ഡിവിഷനും തിരയാനുള്ള ഫിൽട്ടറുകൾ മാത്രമാണ്.',
  'Find Your SSF Unit': 'നിങ്ങളുടെ എസ്എസ്എഫ് യൂണിറ്റ് കണ്ടെത്തുക',
  'Unit Name': 'യൂണിറ്റിന്റെ പേര്',
  District: 'ജില്ല',
  Division: 'ഡിവിഷൻ',
  'Search by unit name': 'യൂണിറ്റിന്റെ പേരിൽ തിരയുക',
  'All Districts': 'എല്ലാ ജില്ലകളും',

  // Dashboard and unit pages
  'My Unit and Points': 'എന്റെ യൂണിറ്റും പോയിന്റുകളും',
  'Verified Points': 'സ്ഥിരീകരിച്ച പോയിന്റുകൾ',
  'My Badges': 'എന്റെ ബാഡ്ജുകൾ',
  'Leave Unit': 'യൂണിറ്റ് വിടുക',
  'All programs': 'എല്ലാ പ്രോഗ്രാമുകളും',
  Announcements: 'അറിയിപ്പുകൾ',
  Rewards: 'പ്രതിഫലങ്ങൾ',
  Rank: 'റാങ്ക്',
  Member: 'അംഗം',
  Points: 'പോയിന്റുകൾ',
  Attended: 'പങ്കെടുത്തു',
  'Share my progress': 'എന്റെ പുരോഗതി പങ്കിടുക',
  'Phone alerts': 'ഫോൺ അറിയിപ്പുകൾ',
  'Turn on': 'ഓൺ ചെയ്യുക',
  'Turn off': 'ഓഫ് ചെയ്യുക',

  // Program page
  'Add to calendar': 'കലണ്ടറിൽ ചേർക്കുക',
  Share: 'പങ്കിടുക',
  'Link copied': 'ലിങ്ക് പകർത്തി',
  'Scan QR': 'QR സ്കാൻ ചെയ്യുക',
  'Venue Code': 'വേദി കോഡ്',
  'Submit Check-In Code': 'ചെക്ക്-ഇൻ കോഡ് സമർപ്പിക്കുക',
  'Photo Wall': 'ഫോട്ടോ വാൾ',
  'Add photos': 'ഫോട്ടോകൾ ചേർക്കുക',
  Polls: 'വോട്ടെടുപ്പുകൾ',
  'New poll': 'പുതിയ വോട്ടെടുപ്പ്',
  'Post poll': 'വോട്ടെടുപ്പ് പോസ്റ്റ് ചെയ്യുക',
  Question: 'ചോദ്യം',
  'Add option': 'ഓപ്ഷൻ ചേർക്കുക',
};

/** Returns the Malayalam for `text` when Malayalam is chosen, otherwise `text` itself. */
export function t(text: string): string {
  return lang === 'ml' ? (ML[text] ?? text) : text;
}
