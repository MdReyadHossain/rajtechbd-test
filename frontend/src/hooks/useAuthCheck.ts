import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import CookieService from '../services/cookie.service';
import { selectUserAuthData } from '../state/features/userAuth/userAuth.selector';

const useAuthCheck = () => {
    const dispatch = useDispatch();
    const [checked, setChecked] = useState(false);
    const userData = useSelector(selectUserAuthData);

    useEffect(() => {
        const accessToken = CookieService.getCookie(import.meta.env.VITE_USER_ACCESS_TOKEN);

        if (accessToken && !userData?.id) {
            // dispatch(getUserData()); // get user data
        }

        setChecked(true);
    }, [dispatch]);

    return checked;
};

export default useAuthCheck;
