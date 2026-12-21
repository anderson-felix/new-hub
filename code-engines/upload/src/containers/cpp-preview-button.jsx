import {connect} from 'react-redux';

import CppPreviewButtonComponent from '../components/cpp-preview-button/cpp-preview-button.jsx';
import {openCppPreviewModal} from '../reducers/modals';

const mapDispatchToProps = dispatch => ({
    onClick: () => dispatch(openCppPreviewModal())
});

export default connect(
    null,
    mapDispatchToProps
)(CppPreviewButtonComponent);
