export const localToday = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export const getSelectedDate = () =>
    sessionStorage.getItem("selected-date") ?? localToday();

export const setSelectedDate = (date: string) => {
    // Don't store today, so it can't go stale after midnight
    if (date === localToday()) sessionStorage.removeItem("selected-date");
    else sessionStorage.setItem("selected-date", date);
};