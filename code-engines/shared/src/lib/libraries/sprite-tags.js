import {defineMessages} from 'react-intl';
import messages from './tag-messages.js';

const picodeMessages = defineMessages({
    robots: {
        defaultMessage: 'Robots',
        description: 'Tag for filtering a library for robots',
        id: 'picode.libraryTags.robots'
    }
});

export default [
    {tag: 'animals', intlLabel: messages.animals},
    {tag: 'people', intlLabel: messages.people},
    {tag: 'robots', intlLabel: picodeMessages.robots},
    {tag: 'fantasy', intlLabel: messages.fantasy},
    {tag: 'dance', intlLabel: messages.dance},
    {tag: 'music', intlLabel: messages.music},
    {tag: 'sports', intlLabel: messages.sports},
    {tag: 'food', intlLabel: messages.food},
    {tag: 'fashion', intlLabel: messages.fashion},
    {tag: 'letters', intlLabel: messages.letters}
];
