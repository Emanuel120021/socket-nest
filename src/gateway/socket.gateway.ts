// src/socket/socket.gateway.ts

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

// Estrutura para rastrear qual rota (Room) cada cliente está observando
interface ClienteObservando {
  [socketId: string]: string; // Ex: 'abc1234': 'ROTA_A'
}

@WebSocketGateway({
  cors: {
    origin: '*', // Permite conexão do Angular
  },
})
export class SocketGateway {
  @WebSocketServer()
  server: Server; // A referência ao servidor Socket.io

  // Mapeia o Socket ID do cliente para a Rota (Room) que ele está assistindo
  private clientes: ClienteObservando = {};

  // =============================================================
  // 1. Gerenciamento de Conexão e Desconexão
  // =============================================================

  handleConnection(client: Socket) {
    console.log(`[CONEXÃO] Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const rotaAnterior = this.clientes[client.id];

    if (rotaAnterior) {
      // 1. Sair da Room no Socket.io
      client.leave(rotaAnterior);
      // 2. Remover do mapa de rastreamento
      delete this.clientes[client.id];
      console.log(
        `[DESCONEXÃO] Cliente ${client.id} saiu e removeu rastreamento da rota ${rotaAnterior}.`,
      );
    }
  }

  // =============================================================
  // 2. Funções do Estudante (Entrar em Rotas/Rooms)
  // =============================================================

  /**
   * O cliente envia o ID da Rota que deseja rastrear.
   * Isso move o cliente para a Room correspondente ao busId.
   */
  @SubscribeMessage('entrar-rota')
  entrarEmRota(
    @ConnectedSocket() client: Socket,
    @MessageBody() busId: string, // O ID da Rota
  ): void {
    // 1. Sair de Rooms anteriores (se houver)
    const rotaAnterior = this.clientes[client.id];
    if (rotaAnterior && rotaAnterior !== busId) {
      client.leave(rotaAnterior);
    }

    // 2. Entrar na nova Room
    client.join(busId);
    this.clientes[client.id] = busId;

    // 3. Confirmar ao cliente
    client.emit('rota-confirmada', {
      busId: busId,
      mensagem: `Você está rastreando a rota ${busId}.`,
    });

    console.log(
      `[RASTREAMENTO] Cliente ${client.id} agora rastreia a rota: ${busId}`,
    );
  }

  // =============================================================
  // 3. Funções do Serviço de Envio de Localização (Bus Tracking)
  // =============================================================

  /**
   * Esta função simula o serviço que envia a localização atual de um ônibus.
   * Transmite a localização APENAS para a Room (rota) específica.
   */
  @SubscribeMessage('enviar-localizacao-onibus')
  enviarLocalizacaoOnibus(
    // Recebe o ID da Rota, Latitude e Longitude
    @MessageBody()
    payload: { busId: string; latitude: number; longitude: number },
  ): void {
    const { busId, latitude, longitude } = payload;

    const novaLocalizacao = {
      busId: busId,
      latitude: latitude,
      longitude: longitude,
      timestamp: new Date().toISOString(),
    };

    // Emitir a localização APENAS para a Room (busId)
    this.server.to(busId).emit('localizacao-atualizada', novaLocalizacao);

    console.log(
      `[ATUALIZAÇÃO] Rota ${busId}: Lat ${latitude}, Lon ${longitude}. Enviada para ${this.server.sockets.adapter.rooms.get(busId)?.size || 0} clientes.`,
    );
  }

  // =============================================================
  // 4. Função Auxiliar para Enviar Mensagens de Teste
  // =============================================================

  /**
   * Uma função simples para testar o envio para uma rota específica (útil no Postman).
   */
  @SubscribeMessage('teste-broadcast')
  testeBroadcast(
    @MessageBody() payload: { busId: string; mensagem: string },
  ): void {
    this.server.to(payload.busId).emit('notificacao-teste', payload.mensagem);
    console.log(
      `[TESTE] Mensagem de teste enviada para a rota ${payload.busId}.`,
    );
  }
}
