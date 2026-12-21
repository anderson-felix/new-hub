// The hub mounts a single project per bundle. Desktop keeps the standalone actions.
let actions = {};

export const setHubActions = value => {
    actions = value;
};

export const getNativeUpload = () => actions.upload;
export const getNativeExport = () => actions.exportProject;
