const greetingByTime = () => {
    const today = new Date();
    const curHr = today.getHours();

    if (curHr < 5) return 'Good evening';
    if (curHr < 12) return 'Good morning';
    else if (curHr < 17) return 'Good afternoon';
    else return 'Good evening';
};

export default greetingByTime;
