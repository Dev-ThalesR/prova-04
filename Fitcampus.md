avaliação front-end de uma aplicação web com next.js 16, clean artchitectura, ddd e tdd

fitcampus academia do campus dominio: planos mensais, mensalidade, encargos por atraos, suspensão e check in com código de curta duração

contexto: A academia do campus quer vender planos mensais pelo navegador, controlar mensalidades e inadimplência, e liberar a entrada por um código de check-om que expira em segundos


papes de acesso: aluno e recepcionista

Especificação do projeto:

    1 Dominio (B)
        Aggregate root Assinatura com os filhos MEnsalidade (de 1 a 12 parcelas geradas na contração, com o número, vencimento, valor e situação). Invariantes ativa, suspensa e cancelada: a parcela N só é paga se as anteriores estiverem pagas e parcela paga não é paga de novo; a assinatura é suspensa quando há mensalidade vencida há mais de 10 dias; só volta a ativa com todas as vencidads quitadas; cancelar exige nenhuma mensalidade em atraso; cancelada é imútavel.
        
        value objects:dinheiro, cpf,dia vencimento(inteiro de 1 a 28, que gera vencimentos mensais a partir da data de contração), atestadomedico(data de emissão;válido por 90 dias) e codigochekin (<idassinatua>~<instanteemsegundos>.<assinatura>,válido por 60 segundos).

        Domain Service CAlculadoraEncargoss; mensalidade em atraso paga multa de 2% mais juros de 0,5% por dia de atraso, ambos sobre o valor da mensalidade; os encargos são limitados a 10% do valor; sem atraso, não há encargo 

        ports: AssinaturaREpository, usuariorepository, relogio, notificador e assinador. o catálogo de planos (BASICO a R$100,00 e plus R$150,00) é fixo no seed 


    2 Casos de Uso

        ContratarPlano(exige atestado válido e gera as mensalidade), PagarMensalidade(calcula os encargos e avisa o aluno pelo Notificador), GerarCodigocheckin, validar checkin(recepcionista), suspenderinadimplentes(acionado por botão da recenpção), cancelarassinatura e listar minhas mensalidades

    
    3 Infraestrutura (D)
        ContratarPLano(exige atestado)