import {connect} from 'react-redux';

import BoardMonitorsComponent from '../components/board-monitors/board-monitors.jsx';
import {closeBoardMonitorsModal} from '../reducers/modals';

// Os monitores não guardam nada no Redux: o que eles mostram vem da placa em
// tempo real (ver lib/use-serial-line.js), e qual monitor está aberto é
// assunto interno do componente. Aqui só entra o abrir/fechar.
const mapDispatchToProps = dispatch => ({
    onClose: () => dispatch(closeBoardMonitorsModal())
});

export default connect(
    null,
    mapDispatchToProps
)(BoardMonitorsComponent);
