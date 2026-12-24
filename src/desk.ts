const KEY = "karl-at-desk"

/** The pier opens at the computer next time, for whoever went into it or asks to go back to it. */
export const sitAtDesk = () => sessionStorage.setItem(KEY, "1")
export const isAtDesk = () => sessionStorage.getItem(KEY) !== null
/** Once there, the next visit starts as usual. */
export const leaveDesk = () => sessionStorage.removeItem(KEY)
