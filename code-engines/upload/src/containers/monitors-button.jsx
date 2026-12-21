import {connect} from 'react-redux';

import MonitorsButtonComponent from '../components/monitors-button/monitors-button.jsx';
import {openBoardMonitorsModal} from '../reducers/modals';

const mapDispatchToProps = dispatch => ({
    onClick: () => dispatch(openBoardMonitorsModal())
});

export default connect(
    null,
    mapDispatchToProps
)(MonitorsButtonComponent);
