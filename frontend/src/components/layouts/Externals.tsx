import React, { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../common/fallback/ErrorFallback.tsx';
import LoadingFallback from '../common/fallback/LoadingFallback.tsx';

interface IProps {
    children: React.ReactNode;
}
const Externals: React.FC<IProps> = ({ children }) => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <ErrorBoundary fallback={<ErrorFallback />}>{children}</ErrorBoundary>
        </Suspense>
    );
};

export default Externals;
