// Each bundle owns one mounted VM. Connection and upload may overlap.
let count = 0;
let notify;

export const observeBoardBusy = callback => {
    notify = callback;
    return () => {
        notify = null;
        count = 0;
    };
};

export const setBoardBusy = busy => {
    const previous = count;
    count = busy ? count + 1 : Math.max(0, count - 1);
    if (notify && Boolean(previous) !== Boolean(count)) notify(count > 0);
};
