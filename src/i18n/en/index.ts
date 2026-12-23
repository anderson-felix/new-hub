import auth from './auth';
import classes from './classes';
import code from './code';
import common from './common';
import courses from './courses';
import editor from './editor';
import groups from './groups';
import home from './home';
import school from './school';

const en: Record<string, string> = {
  ...auth,
  ...classes,
  ...code,
  ...common,
  ...courses,
  ...editor,
  ...groups,
  ...home,
  ...school,
};

export default en;
