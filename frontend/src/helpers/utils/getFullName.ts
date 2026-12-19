export const getFullName = (firstname: string, lastName: string) => {
    let fullName = '';
    if (firstname) fullName += firstname + ' ';
    if (lastName) fullName += lastName;
    return fullName;
};
export default getFullName;
