// SPDX-License-Identifier: GPL-3.0-or-later
// Les langues de la page. Le français est la clé ; pour chaque texte : anglais, italien, espagnol. {0}, {1} : les valeurs.
'use strict';
const TEXTES = {
  // l'en-tête et la connexion
  'Langue': ['Language', 'Lingua', 'Idioma'],
  'Connecter la radio': ['Connect the radio', 'Collega la radio', 'Conectar la radio'],
  'Déconnecter': ['Disconnect', 'Scollega', 'Desconectar'],
  'radio non connectée': ['radio not connected', 'radio non collegata', 'radio no conectada'],
  'radio débranchée': ['radio unplugged', 'radio staccata', 'radio desenchufada'],
  'radio connectée': ['radio connected', 'radio collegata', 'radio conectada'],
  'la radio ne répond plus': ['the radio stopped answering', 'la radio non risponde più', 'la radio ya no responde'],
  'recherche de la radio…': ['looking for the radio…', 'ricerca della radio…', 'buscando la radio…'],
  'connexion…': ['connecting…', 'connessione…', 'conectando…'],
  'port occupé': ['port busy', 'porta occupata', 'puerto ocupado'],
  "<b>Le port ne s'ouvre pas.</b> Un autre programme l'utilise sans doute : ferme le pont Python (wavex_net.py), le logiciel de flash ou un autre onglet, puis reconnecte.": [
    '<b>The port does not open.</b> Another program is probably using it: close the Python bridge (wavex_net.py), the flashing software or another tab, then connect again.',
    "<b>La porta non si apre.</b> Probabilmente la usa un altro programma: chiudi il ponte Python (wavex_net.py), il software di flash o un'altra scheda, poi ricollega.",
    '<b>El puerto no se abre.</b> Seguramente lo usa otro programa: cierra el puente Python (wavex_net.py), el programa de flasheo u otra pestaña y vuelve a conectar.'],
  "<b>Le port est ouvert mais la radio ne répond pas.</b> Vérifie que :<br>• la radio est allumée, et le câble enfoncé à fond ;<br>• c'est le bon port (débranche et rebranche le câble pour le repérer) ;<br>• sur la radio, <b>Tools &gt; Network &gt; OK</b> (ou Settings &gt; Scan &amp; more &gt; Cable = Network).": [
    '<b>The port is open but the radio does not answer.</b> Check that:<br>• the radio is on, and the cable pushed all the way in;<br>• it is the right port (unplug and replug the cable to spot it);<br>• on the radio, <b>Tools &gt; Network &gt; OK</b> (or Settings &gt; Scan &amp; more &gt; Cable = Network).',
    '<b>La porta è aperta ma la radio non risponde.</b> Verifica che:<br>• la radio sia accesa e il cavo inserito fino in fondo;<br>• la porta sia quella giusta (stacca e riattacca il cavo per riconoscerla);<br>• sulla radio, <b>Tools &gt; Network &gt; OK</b> (oppure Settings &gt; Scan &amp; more &gt; Cable = Network).',
    '<b>El puerto está abierto pero la radio no responde.</b> Comprueba que:<br>• la radio está encendida y el cable bien metido;<br>• es el puerto correcto (desenchufa y vuelve a enchufar el cable para reconocerlo);<br>• en la radio, <b>Tools &gt; Network &gt; OK</b> (o Settings &gt; Scan &amp; more &gt; Cable = Network).'],
  '<b>Ce navigateur ne sait pas parler à un port série.</b> Ouvre cette page avec Chrome ou Edge, sur un ordinateur.': [
    '<b>This browser cannot talk to a serial port.</b> Open this page with Chrome or Edge, on a computer.',
    '<b>Questo browser non sa usare una porta seriale.</b> Apri questa pagina con Chrome o Edge, su un computer.',
    '<b>Este navegador no puede usar un puerto serie.</b> Abre esta página con Chrome o Edge, en un ordenador.'],
  "<b>Le navigateur bloque le port série sur cette adresse</b> (http). Pour l'autoriser, une seule fois sur ce PC :<br>1. ouvre <b>{0}</b> ;<br>2. écris <b>{1}</b> dans le cadre, et choisis <b>Enabled</b> ;<br>3. clique sur <b>Relaunch</b> (Redémarrer), puis reviens ici.": [
    '<b>The browser blocks the serial port on this address</b> (http). To allow it, once only on this PC:<br>1. open <b>{0}</b>;<br>2. type <b>{1}</b> in the box, and choose <b>Enabled</b>;<br>3. click <b>Relaunch</b>, then come back here.',
    '<b>Il browser blocca la porta seriale su questo indirizzo</b> (http). Per consentirla, una sola volta su questo PC:<br>1. apri <b>{0}</b>;<br>2. scrivi <b>{1}</b> nel riquadro e scegli <b>Enabled</b>;<br>3. fai clic su <b>Relaunch</b> (Riavvia), poi torna qui.',
    '<b>El navegador bloquea el puerto serie en esta dirección</b> (http). Para permitirlo, una sola vez en este PC:<br>1. abre <b>{0}</b>;<br>2. escribe <b>{1}</b> en el recuadro y elige <b>Enabled</b>;<br>3. haz clic en <b>Relaunch</b> (Reiniciar) y vuelve aquí.'],
  "<b>L'historique ne peut pas être gardé</b> (navigation privée ?) : il sera perdu à la fermeture de la page.": [
    '<b>The history cannot be kept</b> (private browsing?): it will be lost when the page closes.',
    '<b>La cronologia non può essere conservata</b> (navigazione privata?): andrà persa alla chiusura della pagina.',
    '<b>El historial no se puede guardar</b> (¿navegación privada?): se perderá al cerrar la página.'],

  // l'onglet Radio
  'Émission': ['Transmitting', 'Trasmissione', 'Transmisión'],
  'Réception': ['Receiving', 'Ricezione', 'Recepción'],
  'Repos': ['Idle', 'Riposo', 'Reposo'],
  'Retour': ['Back', 'Indietro', 'Atrás'],
  'Batterie {0} V ({1} %)': ['Battery {0} V ({1}%)', 'Batteria {0} V ({1}%)', 'Batería {0} V ({1} %)'],
  'pas de GPS': ['no GPS', 'nessun GPS', 'sin GPS'],
  'Demande du son à la radio…': ['Asking the radio for audio…', "Richiesta dell'audio alla radio…", 'Pidiendo el audio a la radio…'],
  "Squelch fermé, en attente d'un signal": ['Squelch closed, waiting for a signal', 'Squelch chiuso, in attesa di un segnale', 'Squelch cerrado, esperando una señal'],
  'Écouter sur cet ordinateur (FM)': ['Listen on this computer (FM)', 'Ascolta su questo computer (FM)', 'Escuchar en este ordenador (FM)'],
  'Écouter': ['Listen', 'Ascolta', 'Escuchar'],
  'Arrêter': ['Stop', 'Ferma', 'Parar'],
  "Le son passe quand le squelch est ouvert. Pendant l'écoute, les messages et les stations attendent.": [
    'Sound plays while the squelch is open. While listening, messages and stations wait.',
    "L'audio passa quando lo squelch è aperto. Durante l'ascolto, messaggi e stazioni aspettano.",
    'El audio suena cuando el squelch está abierto. Durante la escucha, los mensajes y las estaciones esperan.'],
  'Appelant': ['Caller', 'Chiamante', 'Llamante'],
  'Fréquence (MHz)': ['Frequency (MHz)', 'Frequenza (MHz)', 'Frecuencia (MHz)'],
  'Historique': ['History', 'Cronologia', 'Historial'],
  'Tout sauvegarder': ['Save everything', 'Salva tutto', 'Guardar todo'],
  'Importer': ['Import', 'Importa', 'Importar'],
  'Gardé dans ce navigateur. « Importer » reprend une sauvegarde, ou les fichiers pocsag.json et aprs.json du pont Python.': [
    'Kept in this browser. "Import" takes a saved file, or the Python bridge\'s pocsag.json and aprs.json files.',
    'Conservata in questo browser. "Importa" riprende un salvataggio, o i file pocsag.json e aprs.json del ponte Python.',
    'Guardado en este navegador. «Importar» recupera una copia, o los archivos pocsag.json y aprs.json del puente Python.'],
  'Firmware de la radio': ['Radio firmware', 'Firmware della radio', 'Firmware de la radio'],
  'Télécharger le firmware': ['Download the firmware', 'Scarica il firmware', 'Descargar el firmware'],
  'Installateur': ['Installer', 'Installatore', 'Instalador'],
  'Sauvegarder la radio': ['Back up the radio', 'Salva la radio', 'Copia de la radio'],
  "Fichier sans le codec vocal de Baofeng : l'installateur le reprend de ton fichier Baofeng. Version modifiée de WaveX, non officielle : fais d'abord une sauvegarde.": ["File without Baofeng's voice codec: the installer takes it from your own Baofeng file. A modified, unofficial WaveX: back up first.", "File senza il codec vocale di Baofeng: l'installatore lo prende dal tuo file Baofeng. Versione modificata di WaveX, non ufficiale: fai prima una copia.", "Archivo sin el códec de voz de Baofeng: el instalador lo toma de tu archivo Baofeng. Versión modificada de WaveX, no oficial: haz antes una copia."],
  "Clique sur Déconnecter avant d'installer ou de sauvegarder.": ['Click Disconnect before installing or backing up.', 'Fai clic su Scollega prima di installare o salvare.', 'Haz clic en Desconectar antes de instalar o copiar.'],
  'Code source (GPL-3)': ['Source code (GPL-3)', 'Codice sorgente (GPL-3)', 'Código fuente (GPL-3)'],
  'Bip à chaque message POCSAG': ['Beep on every POCSAG message', 'Bip a ogni messaggio POCSAG', 'Pitido con cada mensaje POCSAG'],
  'Clavier': ['Keypad', 'Tastiera', 'Teclado'],
  'Utiliser': ['Use', 'Usa', 'Usar'],
  'Prendre ce VFO pour émettre': ['Transmit on this VFO', 'Trasmetti su questo VFO', 'Transmitir en este VFO'],
  'émission': ['transmitting', 'trasmissione', 'transmitiendo'],
  'réception': ['receiving', 'ricezione', 'recibiendo'],
  'en service': ['in use', 'in uso', 'en uso'],
  'en veille': ['watched', 'in ascolto', 'a la escucha'],
  'Dual watch : oui': ['Dual watch: on', 'Dual watch: sì', 'Dual watch: sí'],
  'Dual watch : non': ['Dual watch: off', 'Dual watch: no', 'Dual watch: no'],
  'Seul le VFO {0} est écouté.': ['Only VFO {0} is heard.', 'Si ascolta solo il VFO {0}.', 'Solo se escucha el VFO {0}.'],
  'A et B sont écoutés tour à tour. PTT émet sur {0}.': ['A and B are heard in turn. PTT transmits on {0}.', 'A e B si ascoltano a turno. Il PTT trasmette su {0}.', 'A y B se escuchan por turnos. El PTT transmite en {0}.'],
  "En pause : le VFO {0} est en {1}, l'autre n'est pas écouté.": ['Paused: VFO {0} is in {1}, the other one is not heard.', "In pausa: il VFO {0} è in {1}, l'altro non si ascolta.", 'En pausa: el VFO {0} está en {1}, el otro no se escucha.'],
  'Pour voir les zones et les deux VFO, la radio a besoin du nouveau firmware.': ['To show the zones and both VFOs, the radio needs the new firmware.', 'Per vedere le zone e i due VFO, la radio ha bisogno del nuovo firmware.', 'Para ver las zonas y los dos VFO, la radio necesita el nuevo firmware.'],
  'Pour voir les zones, la radio a besoin du nouveau firmware.': ['To show the zones, the radio needs the new firmware.', 'Per vedere le zone, la radio ha bisogno del nuovo firmware.', 'Para ver las zonas, la radio necesita el nuevo firmware.'],
  "La radio n'a pas donné ses zones.": ['The radio did not give its zones.', 'La radio non ha fornito le zone.', 'La radio no ha dado sus zonas.'],
  "La radio n'est pas connectée.": ['The radio is not connected.', 'La radio non è collegata.', 'La radio no está conectada.'],
  "La radio est occupée : ferme l'appli ouverte sur la radio (ou attends la fin de l'émission), puis recommence.": [
    'The radio is busy: close the app open on the radio (or wait for the transmission to end), then try again.',
    "La radio è occupata: chiudi l'app aperta sulla radio (o aspetta la fine della trasmissione), poi riprova.",
    'La radio está ocupada: cierra la app abierta en la radio (o espera a que termine la transmisión) y vuelve a intentarlo.'],
  'La radio a refusé.': ['The radio refused.', 'La radio ha rifiutato.', 'La radio lo ha rechazado.'],
  "La radio n'a pas répondu.": ['The radio did not answer.', 'La radio non ha risposto.', 'La radio no ha respondido.'],
  'Zones et canaux': ['Zones and channels', 'Zone e canali', 'Zonas y canales'],
  'Zone {0}': ['Zone {0}', 'Zona {0}', 'Zona {0}'],
  'Clic droit sur un canal : le modifier, ou le mettre sur le VFO A ou B.': ['Right-click a channel to edit it, or to put it on VFO A or B.', 'Clic destro su un canale: modificalo, o mettilo sul VFO A o B.', 'Clic derecho en un canal: editarlo, o ponerlo en el VFO A o B.'],
  'Modifier…': ['Edit…', 'Modifica…', 'Editar…'],
  'Modifier le canal': ['Edit channel', 'Modifica il canale', 'Editar el canal'],
  'Copier et modifier le canal': ['Copy and edit channel', 'Copia e modifica il canale', 'Copiar y editar el canal'],
  'Nom': ['Name', 'Nome', 'Nombre'],
  'Réception (MHz)': ['Receive (MHz)', 'Ricezione (MHz)', 'Recepción (MHz)'],
  'Émission (MHz)': ['Transmit (MHz)', 'Trasmissione (MHz)', 'Transmisión (MHz)'],
  '= réception': ['= receive', '= ricezione', '= recepción'],
  'Réception seule': ['Receive only', 'Solo ricezione', 'Solo recepción'],
  'Mode': ['Mode', 'Modo', 'Modo'],
  'Largeur': ['Width', 'Larghezza', 'Anchura'],
  'Large (25 kHz)': ['Wide (25 kHz)', 'Larga (25 kHz)', 'Ancha (25 kHz)'],
  'Étroite (12,5 kHz)': ['Narrow (12.5 kHz)', 'Stretta (12,5 kHz)', 'Estrecha (12,5 kHz)'],
  'Tonalité en réception': ['Receive tone', 'Tono in ricezione', 'Tono en recepción'],
  'Tonalité en émission': ['Transmit tone', 'Tono in trasmissione', 'Tono en transmisión'],
  'Tonalité en réception : le haut-parleur reste muet si l\'autre station ne l\'envoie pas. Dans le doute, laisse « Aucune ».': ['Receive tone: the speaker stays silent unless the other station sends it. If unsure, leave it at "None".', 'Tono in ricezione: l\'altoparlante resta muto se l\'altra stazione non lo invia. Nel dubbio, lascia "Nessuno".', 'Tono en recepción: el altavoz queda en silencio si la otra estación no lo envía. Si dudas, deja «Ninguno».'],
  'Aucune': ['None', 'Nessuno', 'Ninguno'],
  'AM (réception)': ['AM (receive)', 'AM (ricezione)', 'AM (recepción)'],
  'SSB (réception)': ['SSB (receive)', 'SSB (ricezione)', 'SSB (recepción)'],
  'Groupe ou ID appelé': ['Group or ID called', 'Gruppo o ID chiamato', 'Grupo o ID llamado'],
  'Appel': ['Call', 'Chiamata', 'Llamada'],
  'Groupe': ['Group', 'Gruppo', 'Grupo'],
  'Privé': ['Private', 'Privata', 'Privada'],
  'Color code': ['Color code', 'Color code', 'Color code'],
  'Timeslot': ['Timeslot', 'Timeslot', 'Timeslot'],
  'Squelch': ['Squelch', 'Squelch', 'Squelch'],
  'Puissance': ['Power', 'Potenza', 'Potencia'],
  'Réglage de la radio': ['Radio\'s setting', 'Impostazione della radio', 'Ajuste de la radio'],
  'Basse': ['Low', 'Bassa', 'Baja'],
  'Moyenne': ['Medium', 'Media', 'Media'],
  'Haute': ['High', 'Alta', 'Alta'],
  'Enregistrer dans': ['Save to', 'Salva in', 'Guardar en'],
  'Annuler': ['Cancel', 'Annulla', 'Cancelar'],
  'Ce canal': ['This channel', 'Questo canale', 'Este canal'],
  'Une copie dans « {0} »': ['A copy in "{0}"', 'Una copia in "{0}"', 'Una copia en «{0}»'],
  'Une copie dans une nouvelle zone, « {0} »': ['A copy in a new zone, "{0}"', 'Una copia in una nuova zona, "{0}"', 'Una copia en una zona nueva, «{0}»'],
  'La radio ne peut pas changer un canal de cette zone : ce sera une copie.': ['The radio cannot change a channel in this zone: a copy will be made.', 'La radio non può cambiare un canale di questa zona: sarà una copia.', 'La radio no puede cambiar un canal de esta zona: será una copia.'],
  'Pour modifier les canaux, la radio a besoin du nouveau firmware (bouton « Télécharger le firmware »).': ['To edit channels, the radio needs the new firmware ("Download the firmware" button).', 'Per modificare i canali, la radio ha bisogno del nuovo firmware (pulsante "Scarica il firmware").', 'Para editar los canales, la radio necesita el nuevo firmware (botón «Descargar el firmware»).'],
  'La liste de la page n\'est plus à jour : « Relire », puis recommence.': ['The page\'s list is out of date: click "Reload", then try again.', 'L\'elenco della pagina non è aggiornato: "Rileggi", poi riprova.', 'La lista de la página ya no está al día: «Releer» y vuelve a intentarlo.'],
  'Il manque le nom.': ['The name is missing.', 'Manca il nome.', 'Falta el nombre.'],
  'Le groupe ou l\'ID va de 0 à 16777215.': ['The group or ID goes from 0 to 16777215.', 'Il gruppo o l\'ID va da 0 a 16777215.', 'El grupo o el ID va de 0 a 16777215.'],
  'Fréquence de 16 à 1300 MHz, par exemple 145.675.': ['Frequency from 16 to 1300 MHz, for example 145.675.', 'Frequenza da 16 a 1300 MHz, per esempio 145.675.', 'Frecuencia de 16 a 1300 MHz, por ejemplo 145.675.'],
  'Memories ne garde que des canaux FM : choisis une autre zone.': ['Memories only keeps FM channels: choose another zone.', 'Memories conserva solo canali FM: scegli un\'altra zona.', 'Memories solo guarda canales FM: elige otra zona.'],
  'Enregistrement dans la radio…': ['Saving to the radio…', 'Salvataggio nella radio…', 'Guardando en la radio…'],
  'La radio n\'a pas répondu : « Relire » pour voir si le canal est enregistré.': ['The radio did not answer: click "Reload" to see whether the channel was saved.', 'La radio non ha risposto: "Rileggi" per vedere se il canale è salvato.', 'La radio no ha respondido: «Releer» para ver si el canal se ha guardado.'],
  'Pas enregistré : il n\'y a plus de place dans la radio.': ['Not saved: the radio has no room left.', 'Non salvato: nella radio non c\'è più spazio.', 'No guardado: ya no queda sitio en la radio.'],
  'Le canal relu dans la radio n\'est pas celui demandé : vérifie-le sur la radio.': ['The channel read back from the radio is not the one asked for: check it on the radio.', 'Il canale riletto dalla radio non è quello richiesto: controllalo sulla radio.', 'El canal releído de la radio no es el pedido: compruébalo en la radio.'],
  '« {0} » est enregistré dans « {1} ».': ['"{0}" is saved in "{1}".', '"{0}" è salvato in "{1}".', '«{0}» está guardado en «{1}».'],
  'Connecte la radio pour voir ses zones.': ['Connect the radio to see its zones.', 'Collega la radio per vedere le sue zone.', 'Conecta la radio para ver sus zonas.'],
  "La lecture de la zone s'est arrêtée : « Relire ».": ['Reading the zone stopped: click "Reload".', 'La lettura della zona si è fermata: "Rileggi".', 'La lectura de la zona se ha detenido: «Releer».'],
  'Chercher un canal': ['Find a channel', 'Cerca un canale', 'Buscar un canal'],
  'Relire': ['Reload', 'Rileggi', 'Releer'],
  'RX seul': ['RX only', 'solo RX', 'solo RX'],
  'Canal {0}': ['Channel {0}', 'Canale {0}', 'Canal {0}'],
  'numérique': ['digital', 'digitale', 'digital'],
  'Aucun canal trouvé.': ['No channel found.', 'Nessun canale trovato.', 'No se ha encontrado ningún canal.'],
  'Lecture…': ['Reading…', 'Lettura…', 'Leyendo…'],
  'Zone vide.': ['Empty zone.', 'Zona vuota.', 'Zona vacía.'],
  'Mettre sur le VFO {0}': ['Put on VFO {0}', 'Metti sul VFO {0}', 'Poner en el VFO {0}'],

  // POCSAG
  'Messages POCSAG': ['POCSAG messages', 'Messaggi POCSAG', 'Mensajes POCSAG'],
  'Filtrer (RIC ou texte)': ['Filter (RIC or text)', 'Filtra (RIC o testo)', 'Filtrar (RIC o texto)'],
  'Export CSV': ['Export CSV', 'Esporta CSV', 'Exportar CSV'],
  'Effacer': ['Clear', 'Cancella', 'Borrar'],
  'Reçu': ['Received', 'Ricevuto', 'Recibido'],
  'Fonction': ['Function', 'Funzione', 'Función'],
  'Bauds': ['Baud', 'Baud', 'Baudios'],
  'Type': ['Type', 'Tipo', 'Tipo'],
  'Message': ['Message', 'Messaggio', 'Mensaje'],
  'chiffres': ['numeric', 'numerico', 'numérico'],
  'texte': ['text', 'testo', 'texto'],
  '{0} message': ['{0} message', '{0} messaggio', '{0} mensaje'],
  '{0} messages': ['{0} messages', '{0} messaggi', '{0} mensajes'],
  '{0} trouvé': ['{0} found', '{0} trovato', '{0} encontrado'],
  '{0} trouvés': ['{0} found', '{0} trovati', '{0} encontrados'],
  'les 1000 derniers affichés': ['the last 1000 shown', 'mostrati gli ultimi 1000', 'se muestran los últimos 1000'],
  'Effacer tous les messages POCSAG de ce navigateur ?': ['Clear all POCSAG messages from this browser?', 'Cancellare tutti i messaggi POCSAG da questo browser?', '¿Borrar todos los mensajes POCSAG de este navegador?'],
  'Aucun message. Sur la radio : appli Pager, ou Settings > APRS & pager > Watch.': ['No messages. On the radio: Pager app, or Settings > APRS & pager > Watch.', 'Nessun messaggio. Sulla radio: app Pager, oppure Settings > APRS & pager > Watch.', 'Ningún mensaje. En la radio: app Pager, o Settings > APRS & pager > Watch.'],

  // APRS
  'Stations APRS entendues': ['APRS stations heard', 'Stazioni APRS ricevute', 'Estaciones APRS oídas'],
  '{0} station': ['{0} station', '{0} stazione', '{0} estación'],
  '{0} stations': ['{0} stations', '{0} stazioni', '{0} estaciones'],
  '{0} avec une position': ['{0} with a position', '{0} con una posizione', '{0} con posición'],
  'Tout voir': ['Show all', 'Mostra tutto', 'Ver todo'],
  'Couv': ['Coverage', 'Copertura', 'Cobertura'],
  'Couverture : la toile des positions entendues': ['Coverage: the web of the positions heard', 'Copertura: la ragnatela delle posizioni ricevute', 'Cobertura: la telaraña de las posiciones oídas'],
  'Indicatif': ['Callsign', 'Nominativo', 'Indicativo'],
  'Entendu': ['Heard', 'Ricevuta', 'Oída'],
  'Distance': ['Distance', 'Distanza', 'Distancia'],
  'Position': ['Position', 'Posizione', 'Posición'],
  'Trames': ['Packets', 'Pacchetti', 'Tramas'],
  'Commentaire': ['Comment', 'Commento', 'Comentario'],
  'Aucune station. Sur la radio : appli APRS, ou Settings > APRS & pager > Watch.': ['No stations. On the radio: APRS app, or Settings > APRS & pager > Watch.', 'Nessuna stazione. Sulla radio: app APRS, oppure Settings > APRS & pager > Watch.', 'Ninguna estación. En la radio: app APRS, o Settings > APRS & pager > Watch.'],
  'Effacer toutes les stations APRS de ce navigateur ?\nCelles que la radio a encore en mémoire reviendront.': [
    'Clear all APRS stations from this browser?\nThose the radio still has in memory will come back.',
    'Cancellare tutte le stazioni APRS da questo browser?\nQuelle che la radio ha ancora in memoria torneranno.',
    '¿Borrar todas las estaciones APRS de este navegador?\nLas que la radio aún tiene en memoria volverán.'],
  'Ma radio': ['My radio', 'La mia radio', 'Mi radio'],
  'ma radio': ['my radio', 'la mia radio', 'mi radio'],
  'relais inconnu': ['unknown digipeater', 'digipeater sconosciuto', 'repetidor desconocido'],
  'nord': ['north', 'nord', 'norte'], 'nord-est': ['north-east', 'nord-est', 'noreste'], 'est': ['east', 'est', 'este'], 'sud-est': ['south-east', 'sud-est', 'sureste'],
  'sud': ['south', 'sud', 'sur'], 'sud-ouest': ['south-west', 'sud-ovest', 'suroeste'], 'ouest': ['west', 'ovest', 'oeste'], 'nord-ouest': ['north-west', 'nord-ovest', 'noroeste'],
  'Distance :': ['Distance:', 'Distanza:', 'Distancia:'],
  'Chemin :': ['Path:', 'Percorso:', 'Camino:'],
  'Trajet :': ['Way:', 'Tragitto:', 'Trayecto:'],
  'WIDE :': ['WIDE:', 'WIDE:', 'WIDE:'],
  'position de la radio inconnue': ['radio position unknown', 'posizione della radio sconosciuta', 'posición de la radio desconocida'],
  '{0}, cap {1}': ['{0}, bearing {1}', '{0}, direzione {1}', '{0}, rumbo {1}'],
  'pas encore connu': ['not known yet', 'non ancora noto', 'aún no se conoce'],
  '{0} relais': ['{0} digipeater(s)', '{0} digipeater', '{0} repetidor(es)'],
  'reçue en direct': ['heard direct', 'ricevuta in diretta', 'recibida en directo'],
  '{0} par les relais': ['{0} through the digipeaters', '{0} attraverso i digipeater', '{0} por los repetidores'],
  'aucun demandé': ['none requested', 'nessuno richiesto', 'ninguno pedido'],
  '{0} trame(s)': ['{0} packet(s)', '{0} pacchetto/i', '{0} trama(s)'],
  'Placer ma radio': ['Place my radio', 'Posiziona la mia radio', 'Situar mi radio'],
  "La radio n'a pas de position GPS : clique sur la carte à l'endroit où elle se trouve.": ['The radio has no GPS position: click the map where it is.', 'La radio non ha una posizione GPS: fai clic sulla mappa nel punto in cui si trova.', 'La radio no tiene posición GPS: haz clic en el mapa donde se encuentra.'],
  'Radio placée à la main.': ['Radio placed by hand.', 'Radio posizionata a mano.', 'Radio situada a mano.'],
  'Pas de GPS : dernière position connue de la radio.': ["No GPS: the radio's last known position.", 'Nessun GPS: ultima posizione nota della radio.', 'Sin GPS: última posición conocida de la radio.'],
  'Relais compris : clique sur une station pour voir son chemin.': ['Digipeaters included: click a station to see its path.', 'Digipeater compresi: fai clic su una stazione per vederne il percorso.', 'Repetidores incluidos: haz clic en una estación para ver su camino.'],
  "Aucune station avec une position pour l'instant.": ['No station with a position yet.', 'Ancora nessuna stazione con una posizione.', 'Aún no hay ninguna estación con posición.'],
  'Couverture totale': ['Total coverage', 'Copertura totale', 'Cobertura total'],
  '{0} positions dans {1} directions': ['{0} positions in {1} directions', '{0} posizioni in {1} direzioni', '{0} posiciones en {1} direcciones'],
  'Il faut des stations dans au moins deux directions': ['Stations in at least two directions are needed', 'Servono stazioni in almeno due direzioni', 'Hacen falta estaciones en al menos dos direcciones'],
  'Trame la plus loin': ['Farthest packet', 'Pacchetto più lontano', 'Trama más lejana'],
  'Cap {0}': ['Bearing {0}', 'Direzione {0}', 'Rumbo {0}'],

  // SSTV
  'Image en cours': ['Current picture', 'Immagine in corso', 'Imagen en curso'],
  "En attente d'une image (appli SSTV ouverte sur la radio)": ['Waiting for a picture (SSTV app open on the radio)', "In attesa di un'immagine (app SSTV aperta sulla radio)", 'Esperando una imagen (app SSTV abierta en la radio)'],
  'Réception {0} · {1} %': ['Receiving {0} · {1}%', 'Ricezione {0} · {1}%', 'Recibiendo {0} · {1} %'],
  'Dernière image : {0}': ['Last picture: {0}', 'Ultima immagine: {0}', 'Última imagen: {0}'],
  'Images reçues': ['Pictures received', 'Immagini ricevute', 'Imágenes recibidas'],
  'Aucune image.': ['No pictures.', 'Nessuna immagine.', 'Ninguna imagen.'],
  'Image SSTV': ['SSTV picture', 'Immagine SSTV', 'Imagen SSTV'],
  'Enregistrer': ['Save', 'Salva', 'Guardar'],

  // sauvegarde
  '{0} message(s) et {1} station(s) ajoutés.': ['{0} message(s) and {1} station(s) added.', '{0} messaggi e {1} stazioni aggiunti.', '{0} mensaje(s) y {1} estación(es) añadidos.'],
  '{0} fichier(s) illisible(s).': ['{0} unreadable file(s).', '{0} file illeggibili.', '{0} archivo(s) ilegible(s).'],
};
const LANGUES = { fr: 'Français', en: 'English', it: 'Italiano', es: 'Español' };
const langue = (() => {                // celle choisie, sinon celle du navigateur, sinon l'anglais
  const l = [localStorage.getItem('langue'), ...(navigator.languages || [navigator.language])].map(x => String(x || '').slice(0, 2).toLowerCase());
  return l.find(x => x in LANGUES) || 'en';
})();
const COL = { en: 0, it: 1, es: 2 }[langue];
function T(fr, ...v) {
  const t = TEXTES[fr];
  return (COL === undefined || !t ? fr : t[COL]).replace(/\{(\d)\}/g, (m, i) => v[i] === undefined ? m : String(v[i]));
}
// un ou plusieurs : en français, zéro est au singulier
const Tn = (n, un, des) => T(n === 1 || (n === 0 && langue === 'fr') ? un : des, n);
const virgule = t => langue === 'en' ? t : t.replace('.', ',');

(() => {                               // les textes d'index.html, et le choix de la langue
  document.documentElement.lang = langue;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const t = n.nodeValue.trim().replace(/\s+/g, ' ');
    if (t && n.parentNode.nodeName !== 'SCRIPT') n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, () => T(t));
  }
  for (const a of ['placeholder', 'title', 'aria-label']) document.querySelectorAll('[' + a + ']').forEach(e => e.setAttribute(a, T(e.getAttribute(a))));
  const s = document.getElementById('langue');
  for (const [k, nom] of Object.entries(LANGUES)) { const o = document.createElement('option'); o.value = k; o.textContent = nom; s.appendChild(o); }
  s.value = langue;
  s.onchange = () => { localStorage.setItem('langue', s.value); location.reload(); };   // (la radio se reconnecte seule)
})();
