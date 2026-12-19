import React from 'react';
import ReactQuill from 'react-quill';
import 'quill-mention';
import 'react-quill/dist/quill.snow.css';
import 'react-quill/dist/quill.bubble.css';

async function suggestPeople(searchTerm: any) {
    let allPeople: any = sessionStorage.getItem('quill_mention_users');
    allPeople = allPeople ? JSON.parse(allPeople) : [];
    return allPeople.filter((person: any) => person.value.toLowerCase().includes(searchTerm.toLowerCase()));
}

const mentionModuleConfig = {
    allowedChars: /^[A-Za-z\sÅÄÖåäö]*$/,
    mentionDenotationChars: ['@'],
    source: async function (searchTerm: any, renderList: any) {
        const matchedPeople = await suggestPeople(searchTerm);
        renderList(matchedPeople);
    },
};

interface Props {
    theme?: string;
    height?: number | string;
    placeholder: string;
    forwardedRef?: React.LegacyRef<ReactQuill>;
    [key: string]: any;
}

const CustomEditorWithMention: React.FC<Props> = ({
    theme = 'snow',
    height = 150,
    placeholder = 'Write your message...',
    forwardedRef,
    ...rest
}) => {
    return (
        <ReactQuill
            ref={forwardedRef}
            style={{ height: height, marginBottom: '48px' }}
            theme={theme}
            placeholder={placeholder}
            modules={{
                mention: mentionModuleConfig,
            }}
            {...rest}
        />
    );
};

export default CustomEditorWithMention;
