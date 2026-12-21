import {connect} from 'react-redux';

import ChooseBoardButtonComponent from '../components/choose-board-button/choose-board-button.jsx';
import {openConnectBoardModal} from '../reducers/modals';

const mapStateToProps = state => ({
    selectedBoard: state.scratchGui.selectedBoard
});

const mapDispatchToProps = dispatch => ({
    onClick: () => dispatch(openConnectBoardModal())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(ChooseBoardButtonComponent);
