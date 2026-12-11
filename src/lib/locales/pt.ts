import { NotificationCode } from '$lib/utils/notifications'

export default {
  l: 'pt',
  language: 'Português',
  common: {
    home: 'Início',
    back: `Voltar`,
    next: `Avançar`,
    finish: 'Concluir',
    save: `Salvar`,
    cancel: `Cancelar`,
    delete: `Excluir`,
    username: `Usuário`,
    password: `Senha`
  },
  notifications: {
    [NotificationCode.INVALID_INPUT]: `Entrada inválida.`,
    [NotificationCode.MISSING_INPUT]: `Informação faltando.`,
    [NotificationCode.UNAUTHORIZED]: `Sem autorização.`,
    [NotificationCode.FORBIDDEN]: `Acesso negado.`,
    [NotificationCode.INVALID_REQUEST]: `Pedido inválido.`,
    [NotificationCode.NOT_FOUND]: `Não encontrado.`,
    [NotificationCode.TOO_MANY_REQUESTS]: `Pedidos demais.`,

    [NotificationCode.SETUP_INVALID_LANGUAGE]: `O idioma precisa ter exatamente 2 caracteres.`,
    [NotificationCode.SETUP_DATABASE_PASSWORD_TOO_SHORT]: `A senha do banco precisa ter pelo menos 12 caracteres.`,
    [NotificationCode.SETUP_ADMIN_USERNAME_TOO_SHORT]: `O usuário admin precisa ter pelo menos 2 caracteres.`,
    [NotificationCode.SETUP_ADMIN_USERNAME_TOO_LONG]: `O usuário admin pode ter no máximo 64 caracteres.`,
    [NotificationCode.SETUP_ADMIN_PASSWORD_TOO_SHORT]: `A senha do admin precisa ter pelo menos 12 caracteres.`,

    [NotificationCode.EMLAT_NAME_TOO_SHORT]: `O nome do EML AdminTool precisa ter pelo menos 2 caracteres.`,
    [NotificationCode.EMLAT_NAME_TOO_LONG]: `O nome do EML AdminTool pode ter no máximo 64 caracteres.`,
    [NotificationCode.EMLAT_INVALID_LANGUAGE]: `O idioma precisa ter exatamente 2 caracteres.`,
    [NotificationCode.EMLAT_UPDATED]: `EML AdminTool atualizado com sucesso.`,
    [NotificationCode.EMLAT_UP_TO_DATE]: `EML AdminTool já está atualizado.`,
    [NotificationCode.EMLAT_UPDATE_FAILED]: `Falha ao atualizar o EML AdminTool. Veja os registros para mais detalhes.`,
    [NotificationCode.EMLAT_RESET_FAILED]: `Falha ao reiniciar o EML AdminTool. Veja os registros para mais detalhes.`,

    [NotificationCode.PROFILE_NAME_TOO_SHORT]: `O nome do perfil precisa ter pelo menos 1 caractere.`,
    [NotificationCode.PROFILE_NAME_TOO_LONG]: `O nome do perfil pode ter no máximo 64 caracteres.`,
    [NotificationCode.PROFILE_ALREADY_EXISTS]: `Já existe um perfil com esse ID.`,
    [NotificationCode.PROFILE_PORT_WITHOUT_IP]: `A porta não pode ser informada sem um endereço IP.`,
    [NotificationCode.PROFILE_INVALID_TCP_PROTOCOL]: `O protocolo TCP precisa ser um destes: modern, 1.6, 1.4-1.5, beta1.8-1.3.`,

    [NotificationCode.EDIT_USER_USERNAME_TOO_SHORT]: `O usuário precisa ter pelo menos 2 caracteres.`,
    [NotificationCode.EDIT_USER_USERNAME_TOO_LONG]: `O usuário pode ter no máximo 64 caracteres.`,

    [NotificationCode.EDIT_ACCOUNT_USERNAME_TOO_SHORT]: `O usuário precisa ter pelo menos 2 caracteres.`,
    [NotificationCode.EDIT_ACCOUNT_USERNAME_TOO_LONG]: `O usuário pode ter no máximo 64 caracteres.`,
    [NotificationCode.EDIT_ACCOUNT_PASSWORD_TOO_SHORT]: `A senha precisa ter pelo menos 8 caracteres.`,

    [NotificationCode.AUTH_SESSION_EXPIRED]: `Sua sessão expirou, entre de novo.`,
    [NotificationCode.AUTH_INVALID_SESSION]: `Sessão inválida, entre de novo.`,

    [NotificationCode.LOGIN_BAD_CREDENTIALS]: `Usuário ou senha incorretos.`,
    [NotificationCode.LOGIN_USERNAME_TOO_SHORT]: `O usuário precisa ter pelo menos 2 caracteres.`,
    [NotificationCode.LOGIN_USERNAME_TOO_LONG]: `O usuário pode ter no máximo 64 caracteres.`,

    [NotificationCode.REGISTER_USERNAME_TOO_SHORT]: `O usuário precisa ter pelo menos 2 caracteres.`,
    [NotificationCode.REGISTER_USERNAME_TOO_LONG]: `O usuário pode ter no máximo 64 caracteres.`,
    [NotificationCode.REGISTER_PASSWORD_TOO_SHORT]: `A senha precisa ter pelo menos 8 caracteres.`,
    [NotificationCode.REGISTER_PIN_INVALID]: `O PIN precisa ter exatamente 3 caracteres.`,
    [NotificationCode.REGISTER_USERNAME_EXISTS]: `Esse usuário já existe.`,

    [NotificationCode.FILESUPDATER_VERSIONS_MISMATCH]: `Versões não conferem.`,
    [NotificationCode.FILESUPDATER_MINECRAFT_VERSION_NOT_FOUND]: `Versão do Minecraft não encontrada.`,
    [NotificationCode.FILESUPDATER_LOADER_VERSION_NOT_FOUND]: `Versão do loader não encontrada.`,
    [NotificationCode.FILESUPDATER_GAME_VERSION_NOT_FOUND]: `Versão do jogo não encontrada.`,

    [NotificationCode.BOOTSTRAPS_MALFORMED_VERSION]: `A versão no arquivo YAML está mal formada.`,
    [NotificationCode.BOOTSTRAPS_INVALID_FILES]: `Um ou mais arquivos de bootstrap enviados são inválidos.`,

    [NotificationCode.MAINTENANCE_INVALID_DATES]: `Datas de manutenção inválidas. A data de início precisa ser antes da data de fim.`,

    [NotificationCode.NEWS_TITLE_TOO_SHORT]: `O título da notícia precisa ter pelo menos 1 caractere.`,
    [NotificationCode.NEWS_TITLE_TOO_LONG]: `O título da notícia pode ter no máximo 255 caracteres.`,

    [NotificationCode.NEWS_CATEGORY_NAME_TOO_SHORT]: `O nome da categoria precisa ter pelo menos 1 caractere.`,
    [NotificationCode.NEWS_CATEGORY_NAME_TOO_LONG]: `O nome da categoria pode ter no máximo 64 caracteres.`,
    [NotificationCode.NEWS_CATEGORY_ALREADY_EXISTS]: `Essa categoria já existe.`,

    [NotificationCode.NEWS_TAG_NAME_TOO_SHORT]: `O nome da etiqueta precisa ter pelo menos 1 caractere.`,
    [NotificationCode.NEWS_TAG_NAME_TOO_LONG]: `O nome da etiqueta pode ter no máximo 64 caracteres.`,
    [NotificationCode.NEWS_TAG_ALREADY_EXISTS]: `Essa etiqueta já existe.`,

    [NotificationCode.BACKGROUND_NAME_TOO_SHORT]: `O nome da imagem de fundo precisa ter pelo menos 1 caractere.`,
    [NotificationCode.BACKGROUND_NAME_TOO_LONG]: `O nome da imagem de fundo pode ter no máximo 255 caracteres.`,
    [NotificationCode.BACKGROUND_INVALID_STATUS]: `Status da imagem de fundo inválido.`,
    [NotificationCode.BACKGROUND_ALREADY_EXISTS]: `Já existe uma imagem de fundo com esse nome.`,

    [NotificationCode.NOT_FOUND_ERROR]: `Não encontrado.`,
    [NotificationCode.DATABASE_ERROR]: `Erro no banco de dados.`,
    [NotificationCode.UPDATER_ERROR]: `Erro no atualizador.`,
    [NotificationCode.FILE_SYSTEM_ERROR]: `Erro nos arquivos.`,
    [NotificationCode.INTERNAL_SERVER_ERROR]: `Erro inesperado.`,
    [NotificationCode.EXTERNAL_API_ERROR]: `Erro na API externa.`,
    [NotificationCode.NETWORK_ERROR]: `Erro de rede. Confira sua conexão com a internet e tente de novo.`
  },
  setup: {
    setup: `Instalação`,
    step1: {
      title: `Primeiro, escolha o idioma do seu EML&nbsp;AdminTool:`,
      subtitle: `Esse idioma vale para todas as pessoas.`,
      other: `Falo outro idioma.`,
      modal: {
        title: `Você fala outro idioma?`,
        content: `O EML AdminTool está disponível em português e em outros idiomas.<br>
No entanto, ficamos felizes em ver este projeto chegando a mais e mais pessoas em diferentes países!<br>
<br>
Por isso, se você quiser ajudar a traduzir o EML AdminTool, os arquivos ficam no nosso GitHub e há um guia de como enviar sua tradução. Se ela for aprovada, entra como opção padrão em uma versão futura!`,
        more: `Mais`
      }
    },
    step2: {
      title: `Agora, escolha uma senha para o seu banco de dados:`,
      subtitle: `Você não vai precisar lembrar dela.`,
      placeholder: `Senha do banco de dados`,
      generate: `Gerar`,
      veryWeak: `Muito fraca`,
      weak: `Fraca`,
      medium: `Média`,
      strong: `Forte`,
      veryStrong: `Muito forte`,
      unwantedChars: `Caracteres não recomendados detectados. Evite usar " / \\ + & # % ? = : @ na sua senha.`
    },
    step3: {
      title: `Depois, escolha o nome do servidor e uma senha:`,
      subtitle: `Esse nome e essa senha serão o login da sua conta administradora.`,
      confirmPassword: `Confirmar senha`
    },
    finally: 'Pronto, agora você já pode usar o EML&nbsp;AdminTool!'
  },
  auth: {
    login: `Entrar`,
    register: `Criar conta`,
    confirmPassword: `Confirmar senha`,
    createAccount: `Criar uma conta aqui.`,
    logInHere: `Entrar aqui.`,
    pin: `PIN`
  },
  leftPanel: {
    settings: `Configurações`,
    profiles: `Perfis`,
    features: `Recursos`,
    logout: `Sair`
  },
  dashboard: {
    welcome: `Bem-vinda, {{username}}!`,
    time: `Horário do servidor`,
    serverStatus: `Status do servidor`,
    undefinedServer: `As informações do servidor do Minecraft não foram definidas.`,
    launcherStatus: `Status do launcher`,
    news: `Novidades`,
    noNews: `Nenhuma novidade ainda.`,
    emlatSettings: {
      title: `Configurações do EML AdminTool`,
      info: {
        title: `Informações`,
        atName: `Nome do AdminTool`,
        language: `Idioma`,
        pin: `PIN`,
        nbUsers: `Número de usuários`,
        modal: {
          title: `Editar informações do EML AdminTool`,
          atName: `Nome do AdminTool`,
          nameWarn: `Trocar o nome do EML AdminTool também troca o seu usuário!`,
          language: `Idioma`,
          pin: `PIN`,
          regeneratePin: `Gerar um PIN novo`
        }
      },
      userManagement: {
        title: `Gerenciar usuários`,
        users: `Usuários`,
        pendingUsers: `Usuários pendentes`,
        wrongPinUsers: `Usuários com PIN errado`,
        deletedUsers: `Usuários excluídos`,
        infoOf: `Informações de {{username}}`,
        permissions: `Permissões`,
        refuseUser: `Recusar usuário`,
        refuseUserWarning: `Tem certeza de que quer recusar este usuário? Ele não vai mais conseguir acessar o EML AdminTool.`,
        deleteUserWarning: `Tem certeza de que quer excluir este usuário?
Ele não vai mais conseguir acessar o EML AdminTool. As ações e os dados dele, porém, não serão apagados.`,
        deleteUserForeverWarning: `Tem certeza de que quer excluir este usuário para sempre?
Todas as ações e os dados dele serão apagados, incluindo notícias publicadas. Isso não tem volta.`,
        modal: {
          title: `Editar informações do usuário`,
          acceptUser: `Aceitar usuário`,
          permissions: `Permissões`
        }
      },
      profileManagement: {
        title: `Gerenciar perfis`,
        profiles: `Perfis`,
        defaultProfile: `Perfil padrão`,
        profileName: `Nome do perfil`,
        profileSlug: `ID do perfil`,
        ip: `Endereço IP`,
        port: `Porta`,
        minecraftVersion: `Versão do Minecraft`,
        modal: {
          title: `Editar informações do perfil`,
          addProfile: `Adicionar perfil`,
          profileName: `Nome do perfil`,
          profileSlug: `ID do perfil`,
          ip: `Endereço IP ou nome de domínio`,
          port: `Porta`,
          minecraftVersion: `Versão do Minecraft`,
          minecraftVersionInfo: `Se o seu servidor do Minecraft é compatível com várias versões, escolha a mais nova versão com a qual ele é compatível.`
        }
      },
      update: {
        title: `Atualização`,
        currentVersion: `Versão atual`,
        latestVersion: `Versão mais nova`,
        releasedOn: `Lançada em {{date}}`,
        openGithub: `Abrir o GitHub`,
        runUpdate: `Atualizar agora`
      },
      vpsAndDockerInfo: {
        title: `Informações do VPS e do Docker`,
        dockerInfo: `Informações do Docker`,
        storage: `Armazenamento`
      },
      dangerZone: {
        title: `Zona de perigo`,
        reset: `Reiniciar o EML AdminTool`,
        resetEMLATWarning: `Tem certeza de que quer reiniciar o EML AdminTool? Todos os dados serão perdidos e ele volta ao estado inicial. Isso não tem volta.
Além disso, garanta que ninguém acesse o EML AdminTool durante a reinicialização: ele não fica protegido durante a instalação!`,
        areYouSure: `Tem certeza?`,
        uninstall: `Como desinstalar o EML AdminTool?`,
        modal: {
          title: `Como desinstalar/reinstalar o EML AdminTool direito?`,
          content: `<p>Para desinstalar o EML AdminTool direito, siga estes passos:</p>
<ol>
  <li>Se o EML AdminTool está instalado em um VPS, acesse o VPS dele via SSH.</li>
  <li>Vá para a pasta de configuração (normalmente <code>~/.eml/admintool</code>).</li>
  <li>Remova os containers com <code>docker compose -f docker-compose.prod.yml down --rmi all -v</code>.</li>
  <li>Apague a pasta de configuração com <code>rm -rf ~/.eml</code>.</li>
</ol>
<p>Depois disso, o EML AdminTool é removido por completo do sistema. Você pode reinstalar seguindo o <a href="https://emlproject.com/docs/install-eml-admintool" target="_blank">guia de instalação</a>.</p>`
        }
      }
    },
    profiles: {
      title: `Perfis`,
      profileManagement: {
        title: `Gerenciar perfis`,
        profiles: `Perfis`,
        addProfile: `Adicionar perfil`,
        defaultProfile: `Perfil padrão`,
        profileName: `Nome do perfil`,
        profileSlug: `ID do perfil`,
        ip: `Endereço IP`,
        port: `Porta`,
        minecraftVersion: `Versão do Minecraft`,
        modal: {
          title: `Editar informações do perfil`,
          addProfile: `Adicionar perfil`,
          profileName: `Nome do perfil`,
          profileSlug: `ID do perfil`,
          ip: `Endereço IP ou nome de domínio`,
          port: `Porta`,
          minecraftVersion: `Versão do Minecraft`,
          minecraftVersionInfo: `Se o seu servidor do Minecraft é compatível com várias versões, escolha a mais nova versão com a qual ele é compatível.`
        }
      }
    },
    account: {
      title: `Configurações da conta`,
      info: {
        title: `Informações da conta`,
        accountType: `Tipo de conta`,
        modal: {
          title: `Editar informações da conta`,
          usernameWarn: `Trocar seu usuário também troca o nome do EML AdminTool!`,
          leaveBlankPassword: `Deixe em branco se não quiser trocar a senha.`,
          newPassword: `Nova senha`,
          confirmPassword: `Confirmar senha`
        }
      },
      appearance: {
        title: `Aparência`,
        theme: `Tema`,
        system: `Usar o tema do sistema`,
        light: `Claro`,
        dark: `Escuro`
      },
      permissions: {
        title: `Permissões`
      },
      dangerZone: {
        title: `Zona de perigo`,
        deleteAccount: `Excluir conta`,
        deleteAccountWarning: `Tem certeza de que quer excluir sua conta? Você não vai mais conseguir acessar o EML AdminTool. As suas ações e dados, porém, não serão apagados.`
      }
    },
    filesUpdater: {
      fileName: `Nome do arquivo`,
      size: `Tamanho`,
      b: `B`
    }
  }
}
