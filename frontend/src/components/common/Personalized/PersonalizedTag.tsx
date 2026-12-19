import React from 'react';
import { Stack, styled } from 'convertupleads-theme';
import TriggerPersonalizedAccordion from './TriggerPersonalizedAccordion';
import { PERSONALIZED_TAGS } from '../../../helpers/constant/personalizeTagConstant';
import CustomPopOver from './CustomPopOver';

const StyledListWrapper = styled(Stack)(() => ({
    gap: '5px',
    maxWidth: '300px !important',
    padding: '8px 10px',
}));

const StyledList = styled('ul')(({ theme }) => ({
    paddingLeft: '6px',
    marginTop: 0,
    marginBottom: '10px',
    '& li': {
        listStyleType: 'none',
        margin: theme.spacing(0.5),
        cursor: 'pointer',
        padding: '4px 10px',
        fontSize: '15px',
        color: theme.palette.text.primary,
        textTransform: 'capitalize',
        transition: 'all 0.3s ease',
        borderRadius: theme.spacing(0.5),
        '&:hover': {
            borderColor: 'transparent',
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
        },
    },
}));

interface Props {
    onClick: (value: string) => void;
    personalizeTagList?: any;
}

const PersonalizedTag: React.FC<Props> = ({ onClick, personalizeTagList = [] }) => {
    const tagList = personalizeTagList?.length > 0 ? personalizeTagList : PERSONALIZED_TAGS;

    return (
        <CustomPopOver buttonText={'Personalized Tags'}>
            <StyledListWrapper>
                {tagList.map((eachGroup: { value: string; label: string; tags: any[] }, eachGroupIndex: number) => (
                    <TriggerPersonalizedAccordion key={eachGroupIndex} title={eachGroup.label} expanded={eachGroupIndex === 0}>
                        <StyledList>
                            {eachGroup.tags.map((eachData: { value: string; label: string }, eachDataIndex: number) => (
                                <li key={eachGroupIndex + '_' + eachDataIndex} onClick={() => onClick(eachData.value)}>
                                    {eachData.label}
                                </li>
                            ))}
                        </StyledList>
                    </TriggerPersonalizedAccordion>
                ))}
            </StyledListWrapper>
        </CustomPopOver>
    );
};

export default PersonalizedTag;
