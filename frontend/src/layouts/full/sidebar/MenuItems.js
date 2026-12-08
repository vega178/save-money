import {
  IconLayoutDashboard, IconReceipt, IconCalendar, IconChess,
} from '@tabler/icons';

import { uniqueId } from 'lodash';

// Titles are translation keys; SidebarItems translates them when it renders.
const Menuitems = [
  {
    navlabel: true,
    subheader: 'nav.home',
  },
  {
    id: uniqueId(),
    title: 'nav.dashboard',
    icon: IconLayoutDashboard,
    href: '/dashboard',
  },
  {
    navlabel: true,
    subheader: 'nav.saveMoney',
  },
  {
    id: uniqueId(),
    title: 'nav.goals',
    icon: IconChess,
    href: '/goals',
  },
  {
    id: uniqueId(),
    title: 'nav.bills',
    icon: IconReceipt,
    href: '/bills',
  },
  {    id: uniqueId(),
    title: 'nav.birthdays',
    icon: IconCalendar,
    href: '/birthdays',
  },
];

export default Menuitems;
