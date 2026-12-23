// More stories for the Story Theater. They need no connection. Spoken lines come from the King James Bible,
// sometimes shortened; the narration tells the story in simple words.
const S = (setting, background, characters, narration, ...lines) => ({ setting, background, characters, narration, lines: lines.map(([who, text]) => ({ who, text })) });
const Q = (q, answer, ...choices) => ({ q, choices, answer });

export const MORE_STORIES = [
  {
    id: 'creation', title: 'God Made Everything', ref: 'Genesis 1-2', moral: 'God made the whole world, and He made you. What He makes is very good.',
    scenes: [
      S('In the beginning', 'night', ['God'], 'Before there were trees or animals or people, there was God. Everything was dark and empty. Then God spoke.', ['God', 'Let there be light.']),
      S('Sky, sea and land', 'sea', ['God'], 'God made the sky and gathered the water into seas. Dry land came up, and God covered it with grass and flowers and fruit trees.', ['God', 'Let the dry land appear.']),
      S('Sun, moon and stars', 'night', ['God'], 'God put the bright sun in the sky for the day, and the moon and stars for the night. There were more stars than anyone could count.', ['God', 'Let there be lights in the firmament of the heaven.']),
      S('Animals everywhere', 'garden', ['Lion', 'Sheep', 'Bird', 'Fish'], 'God filled the sea with fish and the sky with birds. He made big animals and tiny ones, animals that roar and animals that hop.', ['God', 'Let the earth bring forth the living creature after his kind.']),
      S('Adam and Eve', 'garden', ['Adam', 'Eve', 'God'], 'Last of all God made people. He made Adam, and then Eve, so that Adam would not be alone. They were like God in a special way: they could know Him and love Him.', ['God', 'Let us make man in our image, after our likeness.'], ['Adam', 'This is now bone of my bones, and flesh of my flesh.']),
      S('The day of rest', 'field', ['Adam', 'Eve'], 'God looked at everything He had made, and it was very good. On the seventh day God rested, and He made that day special.', ['Adam', 'Thank You, God, for making all of this!']),
    ],
    quiz: [Q('What did God make first?', 2, 'The fish', 'The moon', 'Light', 'Trees'), Q('Who were the first people?', 0, 'Adam and Eve', 'Noah and his sons', 'Mary and Joseph', 'David and Jonathan'), Q('What did God do on the seventh day?', 3, 'He made the birds', 'He made the stars', 'He sent the rain', 'He rested')],
  },
  {
    id: 'joseph', title: 'Joseph and His Brothers', ref: 'Genesis 37-45', moral: 'God can bring good out of the bad things that happen, and He helps us forgive.',
    scenes: [
      S('Jacob’s tents', 'field', ['Jacob', 'Joseph', 'Brother'], 'Jacob loved his son Joseph and gave him a coat of many colours. Joseph also had dreams that his whole family would bow down to him. His brothers were jealous.', ['Brother', 'Behold, this dreamer cometh.']),
      S('The pit', 'desert', ['Joseph', 'Brother', 'Camel'], 'The brothers took Joseph’s coat and threw him into an empty pit. Then they sold him to traders who were going to Egypt.', ['Joseph', 'Please, my brothers, do not send me away!']),
      S('Prison in Egypt', 'cave', ['Joseph'], 'In Egypt Joseph worked hard, but someone lied about him and he was put in prison. Even there, the LORD was with Joseph.', ['Joseph', 'God has not forgotten me.']),
      S('Pharaoh’s dream', 'palace', ['Pharaoh', 'Joseph', 'Cow'], 'One night Pharaoh dreamed of seven fat cows and seven thin cows. No one could tell him what it meant, so they brought Joseph. Seven good years were coming, and then seven hungry years.', ['Pharaoh', 'I have dreamed a dream, and there is none that can interpret it.'], ['Joseph', 'It is not in me: God shall give Pharaoh an answer of peace.']),
      S('The brothers bow down', 'palace', ['Joseph', 'Brother'], 'Pharaoh made Joseph a ruler, and Joseph saved up food for the hungry years. Then his own brothers came to buy grain, and they did not know who he was.', ['Brother', 'To buy food are thy servants come.']),
      S('Together again', 'palace', ['Joseph', 'Brother', 'Jacob'], 'Joseph cried and told them who he was. He did not pay them back for what they did. He forgave them, and the whole family came to live near him.', ['Joseph', 'I am Joseph your brother, whom ye sold into Egypt.'], ['Joseph', 'God did send me before you to preserve life.']),
    ],
    quiz: [Q('What special gift did Jacob give Joseph?', 1, 'A gold ring', 'A coat of many colours', 'A donkey', 'A crown'), Q('Who was with Joseph in prison?', 0, 'The LORD', 'His father', 'Pharaoh', 'A lion'), Q('What did Joseph do when his brothers came?', 2, 'He sent them away hungry', 'He put them in prison for ever', 'He forgave them', 'He hid from them')],
  },
  {
    id: 'moses', title: 'Moses and the Red Sea', ref: 'Exodus 2-15', moral: 'When there is no way through, God can make a way.',
    scenes: [
      S('The baby in the basket', 'river', ['Miriam', 'Princess'], 'Pharaoh wanted to hurt the baby boys of Israel. So one mother put her baby in a basket on the river, and his sister Miriam watched him. Pharaoh’s daughter found him and named him Moses.', ['Princess', 'This is one of the Hebrews’ children.']),
      S('The burning bush', 'mountain', ['Moses', 'God', 'Sheep'], 'When Moses was grown up and looking after sheep, he saw a bush that was on fire but did not burn up. God called to him from the bush.', ['God', 'Put off thy shoes from off thy feet, for the place whereon thou standest is holy ground.'], ['Moses', 'Here am I.']),
      S('Pharaoh says no', 'palace', ['Moses', 'Aaron', 'Pharaoh', 'Frog'], 'Moses and his brother Aaron went to Pharaoh again and again. Pharaoh would not listen, so God sent ten plagues: frogs, flies, hail and more.', ['Moses', 'Thus saith the LORD God of Israel, Let my people go.'], ['Pharaoh', 'I know not the LORD, neither will I let Israel go.']),
      S('Trapped by the sea', 'sea', ['Moses', 'Woman'], 'At last the people left Egypt. But Pharaoh’s army chased them! The sea was in front of them and the chariots were behind them.', ['Woman', 'Where can we go now?'], ['Moses', 'Fear ye not, stand still, and see the salvation of the LORD.']),
      S('A road through the water', 'sea', ['Moses', 'Child', 'Sheep'], 'Moses stretched out his hand over the sea, and God sent a strong wind all night. The water stood up like walls, and everyone walked across on dry ground.', ['Child', 'Look! The water is standing up!']),
      S('Safe on the other side', 'desert', ['Moses', 'Miriam'], 'When the people were safe, the water came back and stopped the army. Miriam took her timbrel, and everybody sang and danced.', ['Miriam', 'Sing ye to the LORD, for he hath triumphed gloriously.']),
    ],
    quiz: [Q('Where did Moses’ mother hide him?', 1, 'In a cave', 'In a basket on the river', 'In the palace', 'In a tree'), Q('What did God tell Pharaoh through Moses?', 3, 'Build a tower', 'Buy more sheep', 'Go to sleep', 'Let my people go'), Q('How did the people cross the sea?', 0, 'They walked on dry ground', 'They swam', 'They took boats', 'They flew')],
  },
  {
    id: 'samuel', title: 'Samuel Hears God', ref: '1 Samuel 3', moral: 'You are never too young to listen to God.',
    scenes: [
      S('The house of the LORD', 'temple', ['Samuel', 'Eli'], 'A boy named Samuel lived in the house of the LORD and helped Eli, the old priest. One night everyone was lying down to sleep.', ['Eli', 'Good night, my son.']),
      S('A voice in the night', 'night', ['Samuel', 'God'], 'Samuel heard someone call his name. He jumped up and ran to Eli.', ['God', 'Samuel!'], ['Samuel', 'Here am I; for thou calledst me.'], ['Eli', 'I called not; lie down again.']),
      S('Again and again', 'temple', ['Samuel', 'Eli'], 'It happened again, and then a third time. Then Eli understood: it was the LORD who was calling the boy.', ['Eli', 'If he call thee, thou shalt say, Speak, LORD; for thy servant heareth.']),
      S('Samuel answers', 'night', ['Samuel', 'God'], 'Samuel lay down again and waited. The LORD came and called as before. This time Samuel knew what to say.', ['God', 'Samuel, Samuel.'], ['Samuel', 'Speak; for thy servant heareth.']),
      S('Samuel grows up', 'field', ['Samuel'], 'Samuel listened to God all his life. He grew up to be a prophet, and he told the whole nation what God said.', ['Samuel', 'I will listen to God every day.']),
    ],
    quiz: [Q('Who did Samuel think was calling him?', 2, 'His mother', 'The king', 'Eli', 'An angel'), Q('How many times did Samuel run to Eli?', 1, 'Once', 'Three times', 'Ten times', 'Never'), Q('What did Samuel say to God?', 0, 'Speak; for thy servant heareth', 'Go away', 'I am too young', 'Come back tomorrow')],
  },
  {
    id: 'esther', title: 'Queen Esther Is Brave', ref: 'Esther 2-8', moral: 'God puts us where we are so that we can help others, even when it takes courage.',
    scenes: [
      S('A new queen', 'palace', ['Esther', 'King'], 'Esther was an orphan girl, and her cousin Mordecai took care of her. The king of Persia chose her to be his queen. She did not tell him that she was Jewish.', ['King', 'You shall be my queen, Esther.']),
      S('A wicked plan', 'city', ['Haman', 'Mordecai'], 'Proud Haman wanted everyone to bow down to him. Mordecai would not do it. So Haman tricked the king into making a law to destroy all the Jewish people.', ['Haman', 'Everyone must bow to me!'], ['Mordecai', 'I will not bow down to you.']),
      S('A message for the queen', 'palace', ['Esther', 'Mordecai'], 'Mordecai asked Esther to speak to the king. But anyone who went to the king without being called could die.', ['Mordecai', 'Who knoweth whether thou art come to the kingdom for such a time as this?'], ['Esther', 'So will I go in unto the king, and if I perish, I perish.']),
      S('Before the king', 'palace', ['Esther', 'King'], 'The people fasted for three days. Then Esther went in. The king held out his golden sceptre: she was safe! She invited the king and Haman to a dinner.', ['King', 'What wilt thou, queen Esther?']),
      S('The dinner', 'palace', ['Esther', 'King', 'Haman'], 'At the second dinner Esther told the king the truth about Haman’s plan.', ['Esther', 'Let my life be given me at my petition, and my people at my request.'], ['King', 'Who is he, and where is he?']),
      S('A day of joy', 'city', ['Esther', 'Mordecai', 'Child'], 'Haman’s plan was stopped, and God’s people were saved. They had a great party, and Jewish families still remember it every year at Purim.', ['Child', 'Thank you, Queen Esther!']),
    ],
    quiz: [Q('Who took care of Esther when she was young?', 1, 'Haman', 'Mordecai', 'The king', 'Moses'), Q('Why was it dangerous to go to the king?', 0, 'You could die if he had not called you', 'He had a lion', 'It was far away', 'He was asleep'), Q('What did Esther do?', 3, 'She ran away', 'She kept quiet', 'She fought a battle', 'She told the king the truth')],
  },
  {
    id: 'daniel', title: 'Daniel and the Lions', ref: 'Daniel 6', moral: 'Keep on praying. God is with those who trust Him.',
    scenes: [
      S('Daniel’s window', 'city', ['Daniel'], 'Daniel lived far from home, in Babylon. Three times every day he knelt by his open window and prayed to God.', ['Daniel', 'I thank You, my God.']),
      S('A trap', 'palace', ['King Darius', 'Ruler'], 'The king liked Daniel best of all his helpers. The other rulers were jealous. They asked the king for a law: for thirty days nobody may pray to anyone but the king.', ['Ruler', 'King Darius, live for ever.'], ['King Darius', 'I will sign it.']),
      S('Daniel still prays', 'city', ['Daniel', 'Ruler'], 'Daniel knew about the law. He went home, opened his window and prayed to God, just as he always did. The rulers saw him and ran to tell the king.', ['Ruler', 'Daniel maketh his petition three times a day.']),
      S('The lions’ den', 'cave', ['King Darius', 'Daniel', 'Lion'], 'The king was very sorry, but he could not change the law. Daniel was put into a den of lions, and a stone was laid over the door.', ['King Darius', 'Thy God whom thou servest continually, he will deliver thee.']),
      S('Shut mouths', 'cave', ['Daniel', 'Angel', 'Lion'], 'All night long God’s angel kept the lions’ mouths shut. They did not even scratch him.', ['Daniel', 'My God hath sent his angel, and hath shut the lions’ mouths.']),
      S('Good morning, Daniel!', 'palace', ['Daniel', 'King Darius'], 'The king could not sleep. Very early he ran to the den and called. Daniel answered! The king was glad, and he told everyone about the living God.', ['King Darius', 'He is the living God, and stedfast for ever.']),
    ],
    quiz: [Q('How many times a day did Daniel pray?', 2, 'Once', 'Twice', 'Three times', 'Never'), Q('Who shut the lions’ mouths?', 0, 'God’s angel', 'The king', 'Daniel', 'The rulers'), Q('What did Daniel do when praying was against the law?', 1, 'He stopped', 'He prayed as he always did', 'He ran away', 'He prayed to the king')],
  },
  {
    id: 'nativity', title: 'Jesus Is Born', ref: 'Luke 1-2', moral: 'God loved us so much that He sent His Son, Jesus, to be our Saviour.',
    scenes: [
      S('A visit from an angel', 'city', ['Mary', 'Angel Gabriel'], 'In the town of Nazareth an angel came to a young woman named Mary. She would have a baby, and He would be the Son of God.', ['Angel Gabriel', 'Fear not, Mary: for thou hast found favour with God.'], ['Mary', 'Be it unto me according to thy word.']),
      S('The road to Bethlehem', 'desert', ['Mary', 'Joseph', 'Donkey'], 'The ruler of Rome wanted everyone to be counted. So Mary and Joseph made the long trip to Bethlehem, the city of David.', ['Joseph', 'We are almost there, Mary.']),
      S('No room', 'night', ['Mary', 'Joseph', 'Sheep', 'Ox'], 'Bethlehem was full, and there was no room for them in the inn. That night baby Jesus was born. Mary wrapped Him up warm and laid Him in a manger.', ['Mary', 'Welcome, little Jesus.']),
      S('Shepherds in the field', 'night', ['Angel', 'Shepherd', 'Sheep'], 'Shepherds were watching their sheep. Suddenly the sky was full of light, and an angel stood before them.', ['Angel', 'Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.'], ['Angel', 'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.']),
      S('They found Him!', 'cave', ['Shepherd', 'Mary', 'Joseph', 'Lamb'], 'The shepherds hurried to Bethlehem and found the baby, just as the angel said. They told everyone, and they went home praising God.', ['Shepherd', 'Glory to God in the highest!']),
    ],
    quiz: [Q('Where was Jesus born?', 1, 'Jerusalem', 'Bethlehem', 'Egypt', 'Rome'), Q('Where did Mary lay the baby?', 0, 'In a manger', 'In a palace bed', 'In a basket on the river', 'On a boat'), Q('Who heard the news from the angel that night?', 2, 'The king', 'The innkeeper', 'Shepherds', 'Soldiers')],
  },
  {
    id: 'storm', title: 'Jesus Calms the Storm', ref: 'Mark 4:35-41', moral: 'Jesus is stronger than anything that scares us.',
    scenes: [
      S('By the lake', 'sea', ['Jesus', 'Peter'], 'All day long Jesus taught people beside the lake. In the evening He got into a boat with His friends.', ['Jesus', 'Let us pass over unto the other side.']),
      S('On the water', 'boat', ['Jesus', 'Peter', 'John'], 'Jesus was tired. He lay down in the back of the boat with His head on a pillow, and He fell asleep.', ['Peter', 'Quiet, everyone. The Master is sleeping.']),
      S('The storm', 'storm', ['Peter', 'John'], 'Then a great storm came. The wind howled and the waves crashed into the boat, until it was almost full of water!', ['John', 'We are sinking!'], ['Peter', 'Master, carest thou not that we perish?']),
      S('Peace, be still', 'boat', ['Jesus', 'Peter', 'John'], 'Jesus woke up. He spoke to the wind and to the sea. And the wind stopped, and there was a great calm.', ['Jesus', 'Peace, be still.'], ['Jesus', 'Why are ye so fearful? how is it that ye have no faith?']),
      S('Who is He?', 'sea', ['Peter', 'John'], 'The friends of Jesus looked at each other. They had never seen anything like it.', ['John', 'What manner of man is this, that even the wind and the sea obey him?']),
    ],
    quiz: [Q('What was Jesus doing in the boat?', 1, 'Fishing', 'Sleeping', 'Singing', 'Rowing'), Q('What did Jesus say to the sea?', 0, 'Peace, be still', 'Go away', 'Come here', 'Be louder'), Q('What happened then?', 3, 'The boat sank', 'It began to snow', 'The storm got worse', 'There was a great calm')],
  },
  {
    id: 'loaves', title: 'A Boy Shares His Lunch', ref: 'John 6:1-14', moral: 'Give Jesus what you have, even if it is small. He can do great things with it.',
    scenes: [
      S('A big crowd', 'mountain', ['Jesus', 'Philip'], 'A great crowd followed Jesus to a mountain, because He made sick people well. There were so many people, and they needed something to eat.', ['Jesus', 'Whence shall we buy bread, that these may eat?'], ['Philip', 'We do not have enough money for all of them!']),
      S('One small lunch', 'field', ['Andrew', 'Boy', 'Jesus'], 'Andrew found a boy who had some food with him: five small loaves of bread and two little fish.', ['Boy', 'You can have mine.'], ['Andrew', 'There is a lad here, which hath five barley loaves, and two small fishes: but what are they among so many?']),
      S('Jesus gives thanks', 'field', ['Jesus', 'Boy'], 'The people sat down on the grass, about five thousand men, with women and children too. Jesus took the bread and gave thanks to God.', ['Jesus', 'Make the men sit down.']),
      S('Enough for everyone', 'field', ['Peter', 'Child', 'Woman', 'Boy'], 'Then the friends of Jesus passed the food around. It did not run out! Everybody ate until they were full.', ['Child', 'May I have some more, please?']),
      S('Twelve baskets', 'field', ['Jesus', 'Philip', 'Andrew'], 'There was even food left over: twelve baskets full. The people knew that God had sent Jesus.', ['Jesus', 'Gather up the fragments that remain, that nothing be lost.']),
    ],
    quiz: [Q('What food did the boy have?', 2, 'Milk and honey', 'Apples and cheese', 'Five loaves and two fish', 'Three cakes'), Q('What did Jesus do before the people ate?', 0, 'He gave thanks', 'He went to sleep', 'He sent them home', 'He sang'), Q('How many baskets were left over?', 3, 'None', 'One', 'Five', 'Twelve')],
  },
  {
    id: 'lostson', title: 'The Son Who Came Home', ref: 'Luke 15:11-32', moral: 'God is like the father in this story: He runs to meet us when we come back to Him.',
    scenes: [
      S('Give me my share', 'field', ['Younger Son', 'Father'], 'Jesus told a story about a man who had two sons. The younger son did not want to stay at home. He asked for his part of the family’s money.', ['Younger Son', 'Father, give me the portion of goods that falleth to me.']),
      S('Far away', 'city', ['Younger Son', 'Friend'], 'He went to a country far away and wasted it all. When the money was gone, his friends were gone too.', ['Friend', 'No money? Goodbye!']),
      S('With the pigs', 'field', ['Younger Son'], 'There was not enough to eat in that land. The only job he could find was feeding pigs, and he was so hungry that he wanted to eat their food.', ['Younger Son', 'I will arise and go to my father.']),
      S('The father runs', 'desert', ['Father', 'Younger Son'], 'While he was still a long way off, his father saw him. The father ran to him, hugged him and kissed him.', ['Younger Son', 'Father, I have sinned against heaven, and in thy sight.'], ['Father', 'Bring forth the best robe, and put it on him.']),
      S('The party', 'palace', ['Father', 'Younger Son', 'Older Son'], 'There was music and dancing and a big dinner. The older brother was angry and would not come in, so the father went out to talk with him too.', ['Father', 'This thy brother was dead, and is alive again; and was lost, and is found.']),
    ],
    quiz: [Q('What did the younger son do with his money?', 0, 'He wasted it', 'He gave it to the poor', 'He bought a farm', 'He saved it'), Q('What did the father do when he saw his son coming?', 1, 'He locked the door', 'He ran to meet him', 'He was angry', 'He hid'), Q('Who is like the father in this story?', 2, 'The pigs', 'A king', 'God', 'The older brother')],
  },
  {
    id: 'zacchaeus', title: 'Zacchaeus Up in a Tree', ref: 'Luke 19:1-10', moral: 'Jesus knows your name, and He came to find people who are lost.',
    scenes: [
      S('Jericho', 'city', ['Zacchaeus', 'Woman'], 'Zacchaeus was a rich tax collector. People thought he took more money than he should, and nobody liked him.', ['Woman', 'He took my money!']),
      S('Too short to see', 'city', ['Zacchaeus', 'Man'], 'One day Jesus came to town, and there was a big crowd. Zacchaeus was short, and he could not see over the people.', ['Zacchaeus', 'I want to see who Jesus is.']),
      S('Up in the tree', 'garden', ['Zacchaeus', 'Jesus'], 'So he ran ahead and climbed up into a sycomore tree. Jesus came along, stopped and looked up.', ['Jesus', 'Zacchaeus, make haste, and come down; for to day I must abide at thy house.']),
      S('Jesus visits', 'palace', ['Zacchaeus', 'Jesus'], 'Zacchaeus was so happy! The people grumbled that Jesus was the guest of a sinner. But Zacchaeus had changed.', ['Zacchaeus', 'Behold, Lord, the half of my goods I give to the poor.'], ['Zacchaeus', 'If I took too much from anyone, I will give back four times as much.']),
      S('Found!', 'palace', ['Jesus', 'Zacchaeus', 'Child'], 'Jesus was glad. This is why He came.', ['Jesus', 'For the Son of man is come to seek and to save that which was lost.']),
    ],
    quiz: [Q('Why did Zacchaeus climb a tree?', 1, 'To pick fruit', 'To see Jesus', 'To hide', 'To sleep'), Q('What did Jesus say He would do?', 0, 'Stay at Zacchaeus’ house', 'Leave town', 'Climb up too', 'Call the soldiers'), Q('How did Zacchaeus change?', 3, 'He grew taller', 'He moved away', 'He became king', 'He gave money back and helped the poor')],
  },
  {
    id: 'easter', title: 'He Is Risen!', ref: 'John 19-20', moral: 'Jesus died for our sins and rose again. He is alive today!',
    scenes: [
      S('The cross', 'mountain', ['Mary', 'John', 'Soldier'], 'Jesus never did anything wrong, but He let Himself be put to death on a cross. He did it for us, to take away our sins. The sky turned dark, and His friends cried.', ['Soldier', 'Truly this was the Son of God.']),
      S('The tomb', 'cave', ['Joseph of Arimathea', 'Nicodemus'], 'Two friends laid His body in a new tomb in a garden, and a great stone was rolled in front of the door.', ['Nicodemus', 'Goodbye, Master.']),
      S('Early on Sunday', 'garden', ['Mary Magdalene', 'Angel'], 'On the first day of the week, very early in the morning, Mary Magdalene came to the garden. The stone was rolled away, and the tomb was empty!', ['Angel', 'He is not here: for he is risen, as he said.']),
      S('Mary sees Jesus', 'garden', ['Mary Magdalene', 'Jesus'], 'Mary stood outside crying. Someone spoke to her. She thought He was the gardener, until He said her name.', ['Jesus', 'Woman, why weepest thou?'], ['Jesus', 'Mary.'], ['Mary Magdalene', 'Master!']),
      S('Behind locked doors', 'palace', ['Jesus', 'Peter', 'Thomas'], 'That evening Jesus came to His friends, and they were filled with joy. Eight days later Thomas saw Him too, and he believed.', ['Jesus', 'Peace be unto you.'], ['Thomas', 'My Lord and my God.']),
      S('Tell everyone', 'mountain', ['Jesus', 'Peter', 'John', 'Matthew'], 'Jesus sent His friends to tell the whole world the good news. And He made them a promise.', ['Jesus', 'Lo, I am with you alway, even unto the end of the world.']),
    ],
    quiz: [Q('What did Mary Magdalene find on Sunday morning?', 2, 'A locked door', 'Many soldiers', 'An empty tomb', 'A garden party'), Q('Who did Mary think Jesus was at first?', 0, 'The gardener', 'Peter', 'A soldier', 'The king'), Q('What did Jesus promise?', 1, 'To go away for ever', 'To be with us always', 'To build a palace', 'To send rain')],
  },
];
