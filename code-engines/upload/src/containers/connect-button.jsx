import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';

import ConnectButtonComponent from '../components/connect-button/connect-button.jsx';
import {openConnectBoardModal} from '../reducers/modals';
import {
    connectSelectedBoard,
    disconnectBoard,
    isBoardConnected,
    onBoardConnectionChange
} from '../lib/board-connection';
import {setBoardBusy} from '../lib/board-busy';
import {getNativeUpload} from '../lib/hub-actions';
import log from '../lib/log';

class ConnectButton extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, ['handleClick', 'handleConnectionChange']);
        this.state = {
            isConnected: isBoardConnected(),
            isConnecting: false
        };
        // Clicou em "Conectar" sem ter placa escolhida: o modal de escolha
        // abriu e a conexão ficou pendente pra continuar assim que a pessoa
        // escolher (ver componentDidUpdate). Não vai pro state porque não muda
        // nada na tela - e não vai pro Redux porque só diz respeito a este
        // clique: quem abre o mesmo modal pelo botão "Escolher placa" não quer
        // o seletor de porta serial pulando na cara.
        this.pendingConnect = false;
    }
    // O estado da conexão não mora no Redux: ele é do mundo físico (o cabo
    // pode ser arrancado a qualquer momento) e quem sabe a verdade é o
    // WebSerialLink. Este botão é o único que precisa saber, então escuta
    // direto a fonte - ver lib/board-connection.js#onBoardConnectionChange.
    componentDidMount () {
        this._unsubscribe = onBoardConnectionChange(this.handleConnectionChange);
    }
    componentDidUpdate (prevProps, prevState) {
        if (prevState.isConnecting !== this.state.isConnecting) {
            setBoardBusy(this.state.isConnecting);
        }
        if (!this.pendingConnect) return;
        // Escolheu a placa no modal: emenda direto no seletor de porta serial,
        // em vez de obrigar a clicar em "Conectar" de novo. Isto roda ainda
        // dentro do clique que escolheu a placa, que é o que a Web Serial API
        // exige pra abrir o seletor (ver lib/board-connection.js).
        if (!prevProps.selectedBoard && this.props.selectedBoard) {
            this.pendingConnect = false;
            this.connectToBoard();
            return;
        }
        // Fechou o modal sem escolher nada: desiste, senão a próxima escolha
        // de placa (pelo botão "Escolher placa", por exemplo) dispararia uma
        // conexão que ninguém pediu. Checar a placa aqui também deixa isto
        // imune à ordem em que o modal despacha escolher-placa e fechar.
        if (prevProps.isChooseBoardOpen && !this.props.isChooseBoardOpen && !this.props.selectedBoard) {
            this.pendingConnect = false;
        }
    }
    componentWillUnmount () {
        if (this.state.isConnecting) setBoardBusy(false);
        if (this._unsubscribe) this._unsubscribe();
    }
    handleConnectionChange (isConnected) {
        this.setState({isConnected});
    }
    async connectToBoard () {
        this.setState({isConnecting: true});
        try {
            await connectSelectedBoard(this.props.selectedBoard);
        } catch (error) {
            // Usuário fechou o seletor de portas: não é erro.
            if (!error || error.name !== 'NotFoundError') log.error(error);
        } finally {
            this.setState({isConnecting: false});
        }
    }
    // Sem placa escolhida ainda, "Conectar" abre o modal de escolha e retoma a
    // conexão sozinho depois (ver componentDidUpdate). Com placa escolhida, só
    // pede a porta serial (ver lib/board-connection.js) — não carrega a
    // extensão piboard/esp32 nem a categoria de blocos de controle remoto ao
    // vivo dela. Conectado, o mesmo botão desconecta.
    async handleClick () {
        if (this.state.isConnected) {
            try {
                await disconnectBoard();
            } catch (error) {
                log.error(error);
            }
            return;
        }
        if (!this.props.selectedBoard) {
            this.pendingConnect = true;
            this.props.onOpenChooseBoard();
            return;
        }
        await this.connectToBoard();
    }
    render () {
        // The app owns the USB connection and the host shows its status.
        if (getNativeUpload()) return null;
        return (
            <ConnectButtonComponent
                isConnected={this.state.isConnected}
                isConnecting={this.state.isConnecting}
                onClick={this.handleClick}
            />
        );
    }
}

ConnectButton.propTypes = {
    isChooseBoardOpen: PropTypes.bool,
    onOpenChooseBoard: PropTypes.func,
    selectedBoard: PropTypes.string
};

const mapStateToProps = state => ({
    isChooseBoardOpen: state.scratchGui.modals.connectBoardModal,
    selectedBoard: state.scratchGui.selectedBoard
});

const mapDispatchToProps = dispatch => ({
    onOpenChooseBoard: () => dispatch(openConnectBoardModal())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(ConnectButton);
