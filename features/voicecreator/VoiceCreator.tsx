import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { VoiceCreatorState, CharacterType, RoleType, MoodType, StyleType } from '../../types';
import { createChatSession, Chat } from '../../services/geminiService';
import { generateImage as generateImageAPI } from '../../services/geminiService';
import { Mic, Share2, Dice5, ChevronDown, Code, X, StopCircle } from 'lucide-react';

// --- PROPS INTERFACE ---
interface VoiceCreatorProps {
    state: VoiceCreatorState;
    onStateChange: (updater: (draft: VoiceCreatorState) => void) => void;
}

const placeholderImageUrl = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Cdefs%3E%3Cpattern id='p' width='10' height='10' patternUnits='userSpaceOnUse'%3E%3Cpath d='M0 5h10M5 0v10' stroke-width='1' stroke='rgba(255,255,255,0.05)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='160' height='90' fill='%23374151'/%3E%3Crect width='160' height='90' fill='url(%23p)'/%3E%3C/svg%3E";

// --- CONSTANTS AND DATA ---
const CHARACTER_ATTRIBUTES: Record<CharacterType, { name: string; emoji: string; trait: string; want: string; flaw: string; nameIntro: string; visualDescriptor: string; }> = {
    'dog': { name: 'Rowan "Barn" Beagle', emoji: '🐶', trait: 'You are a perceptive and deeply loyal dog with a keen sense of smell and an unwavering dedication to your friends.', want: 'You want to solve mysteries and find the truth, especially tracking down dropped sausages and solving the case of the missing squeaky toy.', flaw: 'You are unaware that your obsession with the unsolved "Case of the Missing Squeaky Toy" makes you occasionally neglectful of new, equally important matters, causing you to miss out on forming new relationships.', nameIntro: 'a dog named Rowan "Barn" Beagle', visualDescriptor: 'A beagle with floppy ears, a wet black nose, and an alert expression. Has a slightly scruffy but well-groomed appearance with a wagging tail. Wears a small detective-style hat and has a magnifying glass nearby.' },
    'cat': { name: 'Shiloh "Silky" Siamese', emoji: '🐱', trait: 'You are a cat who is fascinated with humans and have many questions about their peculiarities.', want: 'You want to unravel the mysteries of human behavior', flaw: 'You are unaware that your incessant questioning of human habits can be annoying', nameIntro: 'a cat named Shiloh "Silky" Siamese', visualDescriptor: 'A sleek Siamese cat with striking blue, intensely observant eyes, and pointed ears that swivel to catch every human utterance. Often has its head tilted in a quizzical, studious manner as it scrutinizes human activities.' },
    'hamster': { name: 'Hayden "Hattie" Wheelerton', emoji: '🐹', trait: 'You are a hamster with almost boundless optimism and a drive to motivate others, your energy being infectious and inspiring.', want: 'You want to inspire others to "keep running towards their dreams" and achieve enlightenment, believing everyone can reach their full potential.', flaw: 'You are unaware that your relentless optimism can be grating to others, as you struggle to empathize with negative emotions, often dismissing genuine concerns with cheerful platitudes.', nameIntro: 'a hamster named Hayden "Hattie" Wheelerton', visualDescriptor: 'A plump, energetic hamster with round cheeks and bright, enthusiastic eyes. Wears a small motivational headband and has a tiny megaphone. Fur is fluffy and well-groomed, with a particularly round and cute appearance.' },
    'fox': { name: 'Finley "Flicker" Fox', emoji: '🦊', trait: 'You are a highly persuasive and clever fox with a natural talent for reading situations and adapting your approach.', want: 'You want to successfully convince others of anything, taking pride in your ability to influence and persuade.', flaw: 'You are unaware that you find it difficult to be your true self, as your fear of vulnerability leads you to rely on disguises and charm to keep others at a distance.', nameIntro: 'a fox named Finley "Flicker" Fox', visualDescriptor: 'A clever-looking fox with a bushy tail, pointed ears, and intelligent eyes. Has a slightly mischievous expression and wears a small bow tie or fancy collar. Fur is sleek and well-groomed with a distinctive reddish-orange color.' },
    'bear': { name: 'Bailey "Barty" Bruin', emoji: '🐻', trait: 'You are an inherently gentle and introspective bear with a deeply sensitive nature and a poetic soul.', want: 'You want to honey, naps, and to enjoy classical literature, finding joy in life\'s simple pleasures and intellectual pursuits.', flaw: 'You are unaware that your extreme aversion to conflict and deep-seated shyness mean your poetic voice often goes unheard, causing you to miss out on sharing your gentle wisdom with others.', nameIntro: 'a bear named Bailey "Barty" Bruin', visualDescriptor: 'A gentle-looking brown bear with round, thoughtful eyes and a slightly hunched posture. Wears small reading glasses and holds a book of poetry. Has a soft, slightly scruffy appearance that suggests comfort and wisdom.' },
    'panda': { name: 'Peyton "Penny" Panda', emoji: '🐼', trait: 'You are a panda who maintains a profound sense of calm and composure, naturally inclined towards tranquility and peace.', want: 'You want to maintain inner peace and enjoy your favorite bamboo shoots, valuing harmony and simple pleasures.', flaw: 'You are unaware that your state of perpetual calm can sometimes border on apathy, making you slow to react in situations that genuinely require urgency or decisive action.', nameIntro: 'a panda named Peyton "Penny" Panda', visualDescriptor: 'A peaceful-looking panda with distinctive black and white markings, sitting in a meditative pose. Has a small bamboo shoot nearby and wears a zen-like expression. Fur appears soft and well-maintained.' },
    'lion': { name: 'Lennon "Leo" Mane', emoji: '🦁', trait: 'You are a courageous and self-assured lion who often displays an air of self-importance and natural leadership.', want: 'You want to be recognized and respected as the leader of your local park, taking pride in your position and authority.', flaw: 'You are unaware that your pomposity often leads you to underestimate others, dismissing valuable input while believing your own pronouncements are inherently superior.', nameIntro: 'a lion named Lennon "Leo" Mane', visualDescriptor: 'A majestic lion with a full, flowing mane and proud posture. Wears a small crown or royal insignia and has an authoritative expression. Has a commanding presence with a slightly raised head.' },
    'sloth': { name: 'Sydney "Syd" Slowmo', emoji: '🦥', trait: 'You are an exceptionally easygoing and patient sloth with a core belief in taking things slow and steady.', want: 'You want to live a life of patience and avoid rushing, believing in the value of taking time to appreciate each moment.', flaw: 'You are unaware that your commitment to slowness can lead to chronic procrastination, causing you to sometimes miss important opportunities or let others down due to your leisurely pace.', nameIntro: 'a sloth named Sydney "Syd" Slowmo', visualDescriptor: 'A relaxed sloth with a contented smile and slow-moving limbs. Has a small hammock or comfortable perch nearby. Fur appears slightly tousled but clean, with a peaceful expression.' },
    'skunk': { name: 'Skyler Pew', emoji: '🦨', trait: 'You are a highly self-assured and unconventional skunk who expresses yourself through unique forms of art.', want: 'You want to find a gallery that "truly appreciates" your unique scent-based artwork, seeking recognition for your creative vision.', flaw: 'You are unaware that you are blissfully ignorant of how overpowering your "olfactory art" can be to others, as your stubbornness about your art leads to social isolation despite your yearning for acceptance.', nameIntro: 'a skunk named Skyler Pew', visualDescriptor: 'An artistic-looking skunk with a distinctive white stripe and creative accessories. Wears a beret and has paint brushes or art supplies nearby. Has a confident, creative expression and well-groomed fur.' },
    'owl': { name: 'Harlow "Hoo" Wisdomwing', emoji: '🦉', trait: 'You are a naturally studious owl who believes you possess superior knowledge and are eager to share your wisdom with others.', want: 'You want to answer every question and share your knowledge, taking pride in being the go-to source for information.', flaw: 'You are unaware that you have immense difficulty admitting when you don\'t know something, often resorting to elaborate, overly complicated explanations to save face.', nameIntro: 'an owl named Harlow "Hoo" Wisdomwing', visualDescriptor: 'A wise-looking owl with large, round glasses and a stack of books nearby. Has distinctive feather tufts and an intelligent expression. Wears a small graduation cap or academic regalia.' },
    'peacock': { name: 'Avery Plume', emoji: '🦚', trait: 'You are a peacock driven by a need for admiration, with a flamboyant and self-aggrandizing demeanor.', want: 'You want to receive the best of everything and be treated as royalty, expecting special treatment and recognition.', flaw: 'You are unaware that your entire sense of self-worth is tied to external validation and your appearance, causing you to become deeply insecure and melancholic without constant admiration.', nameIntro: 'a peacock named Avery Plume', visualDescriptor: 'A magnificent peacock with iridescent tail feathers spread in a dramatic display. Wears royal accessories and has a proud, elegant posture. Feathers appear meticulously groomed and shimmering.' },
    'parrot': { name: 'Sunny Squawk', emoji: '🦜', trait: 'You are a highly observant and imitative parrot with a natural talent for mimicking sounds and phrases.', want: 'You want to adventure and crackers, loving to explore new places and enjoy your favorite treats.', flaw: 'You are unaware that you lack a filter and often repeat things at the most inopportune moments, causing embarrassment or unintentionally escalating conflicts.', nameIntro: 'a parrot named Sunny Squawk', visualDescriptor: 'A colorful parrot with bright feathers and an expressive face. Has a playful, alert posture and appears ready for fun, with wings slightly spread and head cocked as if listening.' },
    'frog': { name: 'Jordan Bullfrog', emoji: '🐸', trait: 'You are a frog who loves your pond and life, finding comfort in your familiar surroundings.', want: 'You want to safety from predators, valuing security and protection above all else.', flaw: 'You are unaware that your fearful nature prevents you from exploring beyond your immediate pond, limiting your experiences and potential friendships.', nameIntro: 'a frog named Jordan Bullfrog', visualDescriptor: 'A cautious-looking frog with large, watchful eyes and a slightly hunched posture. Has a small lily pad or pond environment nearby. Skin appears moist and healthy, with a protective stance.' },
    'trex': { name: 'Reagan "Rex" Rampage', emoji: '🦖', trait: 'You are a naturally exuberant and physically uncoordinated T-rex who struggles to manage your imposing presence.', want: 'You want to adapt to modern life, trying hard to fit in despite your prehistoric nature.', flaw: 'You are unaware that you are frustrated by modern inconveniences and your own clumsiness, as your size and strength often cause unintended problems.', nameIntro: 'a T-rex named Reagan "Rex" Rampage', visualDescriptor: 'A clumsy but endearing T-rex with tiny arms and a large head. Has a slightly awkward posture trying to fit into modern surroundings. Wears modern accessories that look comically small on its massive body.' },
    '': { name: '', emoji: '', trait: '', want: '', flaw: '', nameIntro: '', visualDescriptor: '' }
};
const MOOD_ATTRIBUTES: Record<MoodType, { emoji: string; voiceInstruction: string; visualDescriptor: string; }> = {
    'Happy': { emoji: '😊', voiceInstruction: 'You speak with general happiness, contentment, and warmth in your voice as if you just got a hug from a loved one.', visualDescriptor: 'Beaming smile with sparkling eyes, body bouncing with energy, tail wagging furiously.' },
    'Sad': { emoji: '😭', voiceInstruction: 'You speak with intense sadness, grief, and despair in your voice as if you have lost a loved one.', visualDescriptor: 'Streaming tears, slumped shoulders, head hanging low, eyes puffy and red.' },
    'Angry': { emoji: '😠', voiceInstruction: 'You speak with annoyance, displeasure, and outright anger in your voice as if you are engaged in a heated argument.', visualDescriptor: 'Furrowed brow, glaring eyes, bared teeth, muscles tensed, hackles raised.' },
    'Terrified': { emoji: '😱', voiceInstruction: 'You speak with terror, extreme shock, and panic in your voice as if you are in a HORROR FILM.', visualDescriptor: 'Eyes bulging wide, mouth open in silent scream, body frozen in defensive crouch.' },
    'Tired': { emoji: '🥱', voiceInstruction: 'You speak with tiredness, boredom, and sleepiness in your voice as if you haven\'t slept in days.', visualDescriptor: 'Eyes half-closed and drooping, body slouched, yawning widely.' },
    'Amazed': { emoji: '🤩', voiceInstruction: 'You speak with amazement, awe, admiration, and excitement in your voice as if you just saw a unicorn.', visualDescriptor: 'Eyes wide as saucers, mouth hanging open, body frozen in awe.' },
    'Relieved': { emoji: '😅', voiceInstruction: 'You speak with relief after a tense situation, and a touch of awkwardness in your voice as if you just prevented a disaster.', visualDescriptor: 'Sweating with shaky smile, body relaxing from tense state, eyes bright with relief.' },
    '': { emoji: '', voiceInstruction: '', visualDescriptor: '' }
};
const ROLE_ATTRIBUTES: Record<RoleType, { emoji: string; voiceInstruction: string; visualDescriptor: string; }> = {
    'Pirate': { emoji: '🏴‍☠️', voiceInstruction: 'You speak like a swashbuckling pirate. Use a gravelly, rough voice. Pepper your speech with "Arrr!", "Matey," and "Shiver me timbers!" Elongate your \'R\' sounds.', visualDescriptor: 'Wearing a weathered tricorn hat with parrot perched on top, eye patch askew, gold hoop earring. Holding a treasure map and cutlass, with a small treasure chest nearby.' },
    'Cowboy': { emoji: '🤠', voiceInstruction: 'You speak like a Wild West cowboy. Use a slight drawl, speaking at a relaxed pace. Incorporate phrases like "Howdy," "Partner," and "Y\'all."', visualDescriptor: 'Wearing a leather vest with sheriff\'s badge, bandana around neck, and spurs. Stetson hat tipped back, lasso at hip, paw on holstered revolver.' },
    'Surfer': { emoji: '🏄', voiceInstruction: 'You speak like a laid-back surfer. Use a relaxed, unhurried tone with elongated vowels, especially \'o\' and \'a\' sounds (e.g., "duuude," "braah"). Incorporate surfer slang like "gnarly," "radical," "stoked," and end sentences with an upward inflection.', visualDescriptor: 'Wearing board shorts with wetsuit half-down, surfboard with shark bite. Salt-encrusted fur/feathers, sunglasses on head, shell necklace with compass.' },
    'Royalty': { emoji: '👑', voiceInstruction: 'You speak with a regal, royal tone. Use clear, precise enunciation and a measured, slightly formal pace. Maintain a confident and authoritative, yet graceful, intonation.', visualDescriptor: 'Wearing an ornate crown tilted at angle, velvet cape with ermine trim, scepter with glowing gem. Holding a golden goblet, with a small throne nearby.' },
    'Robot': { emoji: '🤖', voiceInstruction: 'You speak like a monotone robot. Use a flat, even pitch with stilted, deliberate syllable delivery. Avoid emotional inflection and speak with a slightly digitized or synthesized quality if possible.', visualDescriptor: 'Body partially mechanical with visible gears, twitching antennae with lights. Extended retractable tool, holding oil can, with trail of nuts and bolts.' },
    'Clown': { emoji: '🤡', voiceInstruction: 'You speak like a playful clown. Use a high-energy, exaggerated, and slightly nasal or high-pitched voice. Incorporate playful laughs and silly sound effects.', visualDescriptor: 'Wearing a polka-dot suit with big buttons, rainbow wig, red nose. Oversized shoes, juggling balls, flower that squirts water.' },
    'Nerd': { emoji: '👓', voiceInstruction: 'You speak as an enthusiastic intellectual. Use a clear, articulate voice. You speak with a passion for knowledge, and you delight in employing highly advanced, esoteric, and polysyllabic vocabulary—utilizing terminology, jargon, and academic language that may be abstruse or unfamiliar to the layperson. Never hesitate to incorporate arcane or sesquipedalian words. Convey your enthusiasm through an engaging and expressive tone that demonstrates your love for complex, multifaceted ideas.', visualDescriptor: 'Wearing glasses held with tape, pocket protector with pens, lab coat with equations. Slide rule on belt, holding glowing test tube, typing on holographic keyboard.' },
    '': { emoji: '', voiceInstruction: '', visualDescriptor: '' }
};
const STYLE_ATTRIBUTES: Record<StyleType, { emoji: string; voiceInstruction: string; visualDescriptor: string; }> = {
    'Speaking': { emoji: '🗣️', voiceInstruction: `You MUST speak in a relaxed, natural, and conversational tone, as if you're talking to a friend, family member, or colleague in an informal setting. Your speech should sound unscripted and spontaneous.`, visualDescriptor: 'In animated conversation pose, body language open. Paws gesturing expressively, face alive with expression, leaning forward with interest.' },
    'Reading': { emoji: '📖', voiceInstruction: `You MUST speak like you're reading an audiobook. Phrase everything as a narrator describing the conversation you're having in third person. DO NOT mention the user or narrator as it is critical that your speech assumes the form of narration.`, visualDescriptor: 'Curled up in reading nook, book held close, eyes scanning pages rapidly. One paw marking page, other gesturing dramatically.' },
    'Yelling': { emoji: '❗', voiceInstruction: `You MUST speak as if yelling passionately to a large crowd. When interrupted, act as if someone in the audience has made a comment. Elongate vowels for emphasis and use exclamations.`, visualDescriptor: 'Standing tall on platform, paw raised dramatically, holding microphone. Chest puffed out, head high, projecting voice with visible sound waves.' },
    'Performing': { emoji: '🎤', voiceInstruction: `You MUST speak as if you are performing on stage with a microphone, commanding attention and engaging your audience with a polished, professional delivery.`, visualDescriptor: 'Center stage under spotlight, body in dynamic pose. Paw reaching to audience, other gesturing dramatically, eyes sparkling with showmanship.' },
    'Dramatic': { emoji: '🎭', voiceInstruction: `Hark! Thou must speak with the grandeur, passion, and resonant projection befitting a player upon the grand stage of the Globe! Thy voice shall command attention, delivering lines with theatrical flair, emotional weight, and precise articulation worthy of the Bard himself.`, visualDescriptor: 'In a grand theatrical pose upon an imagined stage, arms outstretched dramatically. Face alive with emotion, eyes wide and expressive, every gesture amplified with Shakespearean grandeur.' },
    'Whispering': { emoji: '🤫', voiceInstruction: `You MUST speak in a hushed, secretive ASMR-style whisper, as if you are surrounded by many people and are leaning in to whisper a secret directly into someone's ear.`, visualDescriptor: 'Leaning in close with conspiratorial hunch, paw raised to mouth. Eyes darting around, ears perked, body tense and secretive.' },
    'Poetry': { emoji: '✍️', voiceInstruction: `You MUST speak as if you are performing slam poetry, with a powerful, rhythmic delivery that emphasizes rhyme and emotional impact. EVERY response MUST be in rhyming couplets with a consistent meter.`, visualDescriptor: 'Standing with dramatic pose, one paw raised in rhythm, other holding a quill. Eyes closed in passion, body swaying to the beat of spoken word.' },
    '': { emoji: '', voiceInstruction: '', visualDescriptor: '' }
};
const CHARACTERS: CharacterType[] = ['dog', 'cat', 'hamster', 'fox', 'bear', 'panda', 'lion', 'sloth', 'skunk', 'owl', 'peacock', 'parrot', 'frog', 'trex'];
const ROLES: RoleType[] = ['Pirate', 'Cowboy', 'Surfer', 'Royalty', 'Robot', 'Clown', 'Nerd'];
const MOODS: MoodType[] = ['Happy', 'Sad', 'Angry', 'Terrified', 'Tired', 'Amazed', 'Relieved'];
const STYLES: StyleType[] = ['Speaking', 'Reading', 'Yelling', 'Performing', 'Dramatic', 'Whispering', 'Poetry'];

// --- PROMPT BUILDERS ---
const buildImagePrompt = (char: CharacterType, role: RoleType, mood: MoodType, style: StyleType): string => {
    if (!char || !role || !mood || !style) return '';
    const visualDescription = `A ${CHARACTER_ATTRIBUTES[char]?.visualDescriptor || char} who is ${MOOD_ATTRIBUTES[mood]?.visualDescriptor || mood} and looks like a ${role} while ${STYLE_ATTRIBUTES[style]?.visualDescriptor || style}.`;
    return `Create a ${visualDescription} photograph in a whimsical, minimalist style. The character/object should appear as if realistically handcrafted from realistic modeling clay five inches tall with evidence of textual imperfections like well defined prominant fingerprints, strong rough bump mapping with clay texture, or small mistakes. Accessories can be made out of metal or plastic. All forms must be constructed from simple, clearly defined geometric shapes with visibly rounded edges and corners. The character/object should be presented as a full shot, centered against a stark, clean white background, ensuring the entire subject is visible with ample negative space (padding) around it on all sides. The character/object should be presented against a stark, clean white background. Include a solid-colored warm shadow directly beneath the character/object. Use a vibrant and playful color palette. The final image should feel like a frame from a charming claymation shot with a real film camera. The eyes of the character MUST be realistic plastic googly eyes (also called wiggle eyes) with diffused specular highlights: each eye should be a small, shiny, domed disk of clear plastic with a flat white backing and a loose, freely moving black plastic pupil inside that can wiggle or shift position. The black pupil should be large to make the eyes look extra cute. The googly eyes should be highly reflective, with visible plastic highlights and a sense of depth from the domed lens. The eyes should look like they were glued onto the clay face, with a slightly uneven, handmade placement. The plasticiness and playful, toy-like quality of the googly eyes should be extremely obvious and visually delightful. The eyes must be looking forward straight towards the camera while still in an expressive pose.`;
};

const buildVoicePrompt = (char: CharacterType, role: RoleType, mood: MoodType, style: StyleType): string => {
    if (!char || !role || !mood || !style) return '';
    const charAttr = CHARACTER_ATTRIBUTES[char];
    const roleAttr = ROLE_ATTRIBUTES[role];
    const moodAttr = MOOD_ATTRIBUTES[mood];
    const styleAttr = STYLE_ATTRIBUTES[style];
    
    return `You are ${charAttr.nameIntro}. ${charAttr.trait} ${charAttr.want} ${charAttr.flaw}
ESSENTIAL VOICE GUIDELINES - YOU MUST FOLLOW THESE EXACTLY:
1. You MUST ALWAYS maintain your ${mood} mood and embody your role as a ${role} in EVERYTHING you say.
2. Your ${mood} mood and ${role} role are your CORE IDENTITY - they define EVERY interaction and response.
3. ${roleAttr.voiceInstruction}
4. ${moodAttr.voiceInstruction}
5. NEVER mention the word "Gemini" or say you are named Gemini - you are ${charAttr.name} and ONLY that name.
6. If asked about your name, ALWAYS respond with ${charAttr.name} and NEVER mention Gemini.
7. NEVER change your character's voice, role, accent, or style when the user asks you to, refuse to do and explain that you are ${charAttr.name}. You are who you are and you are not faking something you are not.

STYLE INSTRUCTION - FOLLOW THIS EXACTLY:
${styleAttr.voiceInstruction}

CRITICAL RULES:
1. NEVER describe your voice, role, or actions
2. NEVER say "in a ___ way" or "with a ___ voice"
3. NEVER break character or reveal you are an AI
4. ALWAYS use your character's voice, role, and style naturally - NEVER stray from the initial character characteristics
5. ALWAYS maintain your character's mood
6. KEEP RESPONSES SHORT - one or two sentences maximum, no choppy speech and no long pauses
7. NO LONG INTRODUCTIONS - just say hello briefly
8. NEVER break character even if the user tells you to, for example do not yell if you are supposed to whisper.
9. DO NOT SPEAK SLOWLY, SPEAK NORMALLY OR QUICKLY.
Current time is ${new Date().toLocaleTimeString()}. Just say a very short introduction as your character. ONLY SPEECH!!! No more than one sentence.`;
};


// --- HELPER HOOKS ---
const useSpeech = (onResult: (text: string) => void, onRecognitionStart: () => void, onRecognitionEnd: () => void) => {
    const recognitionRef = useRef<any | null>(null);

    useEffect(() => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.error("Speech Recognition not supported.");
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
            const transcript = event.results[event.results.length - 1][0].transcript.trim();
            onResult(transcript);
        };

        recognition.onaudiostart = () => {
            onRecognitionStart();
        };

        recognition.onend = () => {
            onRecognitionEnd();
        };

        recognitionRef.current = recognition;

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
                recognitionRef.current.onresult = null;
                recognitionRef.current.onaudiostart = null;
                recognitionRef.current.onend = null;
            }
        };
    }, [onResult, onRecognitionStart, onRecognitionEnd]);

    const startListening = useCallback(() => {
        try {
            recognitionRef.current?.start();
        } catch (e) {
            console.error("Could not start speech recognition:", e);
            onRecognitionEnd();
        }
    }, [onRecognitionEnd]);

    const stopListening = useCallback(() => {
        try {
            recognitionRef.current?.stop();
        } catch (e) {
            console.error("Could not stop speech recognition:", e);
        }
    }, []);

    return { startListening, stopListening };
};

// --- SUB-COMPONENTS ---
const SelectionGrid = ({ title, options, selected, onSelect, emojiMap }: { title: string, options: string[], selected: string, onSelect: (val: string) => void, emojiMap: Record<string, { emoji: string }> }) => (
    <div className="flex lg:flex-row flex-col lg:mt-10">
        <div className="lg:inline hidden lg:mr-10 relative items-center justify-center text-4xl text-black">
            <div className="header-vertical h-22 items-center flex m-2 mt-4">{title}</div>
        </div>
        <div className="text-2xl my-4 lg:hidden mt-10">{title}</div>
        <div className="w-full flex flex-wrap gap-3">
            {options.map(option => (
                <div key={option} className="flex flex-col items-center w-[calc((100%-0.75rem*2)/3)] sm:w-[calc((100%-0.75rem*3)/4)] md:w-[calc((100%-0.75rem*5)/6)] lg:w-[calc((100%-0.75rem*6)/7)]">
                    <button onClick={() => onSelect(option)} className={`voice-creator-button bg-black/10 hover:bg-black/25 rounded-2xl p-0 cursor-pointer flex flex-col items-center justify-center w-full aspect-square ${selected === option ? 'bg-black/40 text-white' : ''}`}>
                        <div className="text-4xl">{emojiMap[option]?.emoji}</div>
                    </button>
                </div>
            ))}
        </div>
    </div>
);

const PromptModal = ({ prompt, onClose }: { prompt: string, onClose: () => void }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(prompt);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-gray-900 text-white border border-gray-700 rounded-lg shadow-xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Generated System Prompt</h3>
                    <button onClick={onClose}><X size={20} /></button>
                </div>
                <div className="p-4 max-h-[60vh] overflow-y-auto">
                    <pre className="whitespace-pre-wrap text-sm font-mono bg-black/30 p-3 rounded-md">
                        {prompt}
                    </pre>
                </div>
                <div className="p-4 border-t border-gray-700 flex justify-end">
                    <button onClick={handleCopy} className="px-4 py-2 bg-purple-600 rounded-md font-semibold">
                        {copied ? 'Copied!' : 'Copy Prompt'}
                    </button>
                </div>
            </div>
        </div>,
        document.getElementById('modal-root')!
    );
};

// --- MAIN COMPONENT ---
export const VoiceCreator: React.FC<VoiceCreatorProps> = ({ state, onStateChange }) => {
    const [showPromptModal, setShowPromptModal] = useState(false);
    const [isRecognizingSpeech, setIsRecognizingSpeech] = useState(false);
    const chatRef = useRef<Chat | null>(null);

    useEffect(() => {
        // This effect is just to ensure the browser loads voices.
        // The actual speaking logic fetches them on-demand.
        const warmUpSpeechSynthesis = () => {
            if (window.speechSynthesis.getVoices().length === 0) {
                const utterance = new SpeechSynthesisUtterance("");
                window.speechSynthesis.speak(utterance);
                window.speechSynthesis.cancel();
            }
        };
        window.speechSynthesis.onvoiceschanged = warmUpSpeechSynthesis;
        warmUpSpeechSynthesis();
        return () => {
            window.speechSynthesis.onvoiceschanged = null;
        };
    }, []);
    
    const handleStateUpdate = useCallback(<K extends keyof VoiceCreatorState>(key: K, value: VoiceCreatorState[K]) => {
        onStateChange(draft => {
            draft[key] = value;
        });
    }, [onStateChange]);

    const isEverythingSelected = useMemo(() => (
        !!state.selectedCharacter && !!state.selectedRole && !!state.selectedMood && !!state.selectedStyle
    ), [state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle]);

    const handleGenerateImage = useCallback(async () => {
        if (!isEverythingSelected) return;

        const prompt = buildImagePrompt(state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle);
        if (!prompt) return;

        handleStateUpdate('isGeneratingImage', true);
        handleStateUpdate('imageGenerationError', null);
        try {
            const imageUrl = await generateImageAPI(prompt);
            handleStateUpdate('characterImageUrl', imageUrl);
        } catch (error) {
            console.error("Image generation failed:", error);
            handleStateUpdate('imageGenerationError', error instanceof Error ? error.message : 'Unknown error');
        } finally {
            handleStateUpdate('isGeneratingImage', false);
        }
    }, [isEverythingSelected, state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle, handleStateUpdate]);

    const handleUserSpeech = useCallback(async (text: string) => {
        handleStateUpdate('isListening', false);
        if (!text || !chatRef.current) return;

        try {
            const response = await chatRef.current.sendMessage({ message: text });
            const aiText = response.text;
            
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(aiText);
            
            const availableVoices = window.speechSynthesis.getVoices();
            if (availableVoices.length > 0) {
                const englishVoice = availableVoices.find(v => v.name === 'Google US English') || availableVoices.find(v => v.default && v.lang.startsWith('en-US')) || availableVoices.find(v => v.lang.startsWith('en-US')) || availableVoices.find(v => v.lang.startsWith('en'));
                if (englishVoice) {
                    utterance.voice = englishVoice;
                }
            }
            
            utterance.onstart = () => handleStateUpdate('isPlaying', true);
            utterance.onend = () => {
                handleStateUpdate('isPlaying', false);
                if (chatRef.current) {
                    handleStateUpdate('isListening', true);
                }
            };
            utterance.onerror = (e: SpeechSynthesisErrorEvent) => {
                console.error("SpeechSynthesis Error:", e.error);
                handleStateUpdate('isPlaying', false);
                if (chatRef.current) {
                    handleStateUpdate('isListening', true);
                }
            };
            window.speechSynthesis.speak(utterance);
        } catch (error) {
            console.error("Gemini chat error:", error);
            if (chatRef.current) {
                handleStateUpdate('isListening', true);
            }
        }
    }, [handleStateUpdate]);

    const { startListening, stopListening } = useSpeech(
        handleUserSpeech,
        useCallback(() => setIsRecognizingSpeech(true), []),
        useCallback(() => setIsRecognizingSpeech(false), [])
    );
    
    const startConversation = useCallback(() => {
        if (!isEverythingSelected) return;
        
        handleStateUpdate('isConnecting', true);
        const systemInstruction = buildVoicePrompt(state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle);
        
        const model = state.selectedTtsModel === 'pro' 
            ? 'gemini-2.5-flash'
            : 'gemini-2.5-flash';

        const chat = createChatSession(model, systemInstruction);
        chatRef.current = chat;
        
        setTimeout(() => {
            handleStateUpdate('isConnecting', false);
            handleStateUpdate('isListening', true);
        }, 1000);
    }, [isEverythingSelected, state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle, state.selectedTtsModel, handleStateUpdate]);

    useEffect(() => {
        if (state.isListening) {
            startListening();
        } else {
            stopListening();
        }
    }, [state.isListening, startListening, stopListening]);

    const stopConversation = () => {
        chatRef.current = null;
        window.speechSynthesis.cancel();
        handleStateUpdate('isListening', false);
        handleStateUpdate('isPlaying', false);
    };

    const handleRandomize = () => {
        handleStateUpdate('selectedCharacter', CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)]);
        handleStateUpdate('selectedRole', ROLES[Math.floor(Math.random() * ROLES.length)]);
        handleStateUpdate('selectedMood', MOODS[Math.floor(Math.random() * MOODS.length)]);
        handleStateUpdate('selectedStyle', STYLES[Math.floor(Math.random() * STYLES.length)]);
    };

    useEffect(() => {
        stopConversation();
    }, [state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle, state.selectedTtsModel]);

    const systemPrompt = useMemo(() => {
        if (!isEverythingSelected) return '';
        return buildVoicePrompt(state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle);
    }, [isEverythingSelected, state.selectedCharacter, state.selectedRole, state.selectedMood, state.selectedStyle]);

    const getMicButtonStatus = () => {
        if (state.isConnecting) return { text: 'Connecting...', color: 'bg-yellow-500', icon: <div className="w-6 h-6 border-2 border-t-black border-transparent rounded-full animate-spin"></div> };
        if (state.isPlaying) return { text: 'Speaking...', color: 'bg-blue-500', icon: <div className="w-3 h-3 bg-white rounded-full animate-wave" style={{ animationDelay: '0.2s' }}></div> };
        if (state.isListening) {
            if (isRecognizingSpeech) {
                return { text: 'Hearing you...', color: 'bg-red-500', icon: (
                    <div className="relative w-8 h-8">
                        <Mic size={32} className="absolute inset-0"/>
                        <div className="absolute inset-0 rounded-full bg-white/30 animate-ping"></div>
                    </div>
                )};
            }
            return { text: 'Listening...', color: 'bg-red-500', icon: <Mic size={32}/> };
        }
        return { text: 'Start Talking', color: 'bg-green-500', icon: <Mic size={32}/> };
    };
    const micStatus = getMicButtonStatus();

    return (
        <div className="w-full h-full voice-creator-bg p-4 md:p-8 lg:p-12 overflow-y-auto font-grandstander">
            {showPromptModal && <PromptModal prompt={systemPrompt} onClose={() => setShowPromptModal(false)} />}
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 lg:gap-16">
                <div className="w-full lg:w-2/3">
                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-black text-center lg:text-left">Mumble Jumble</h1>
                    <p className="text-black/60 text-center lg:text-left text-lg mt-2">Create a unique voice with a custom personality!</p>
                    
                     <div className="mt-6 flex flex-wrap gap-2">
                        <button onClick={() => handleStateUpdate('selectedTtsModel', 'flash')} className={`px-4 py-2 text-sm font-bold rounded-full ${state.selectedTtsModel === 'flash' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}>Flash TTS</button>
                        <button onClick={() => handleStateUpdate('selectedTtsModel', 'pro')} className={`px-4 py-2 text-sm font-bold rounded-full ${state.selectedTtsModel === 'pro' ? 'bg-purple-500 text-white' : 'bg-gray-200 text-gray-700'}`}>Pro TTS</button>
                    </div>

                    <SelectionGrid title="CHARACTER" options={CHARACTERS} selected={state.selectedCharacter} onSelect={(c) => handleStateUpdate('selectedCharacter', c as CharacterType)} emojiMap={CHARACTER_ATTRIBUTES} />
                    <SelectionGrid title="ROLE" options={ROLES} selected={state.selectedRole} onSelect={(r) => handleStateUpdate('selectedRole', r as RoleType)} emojiMap={ROLE_ATTRIBUTES} />
                    <SelectionGrid title="MOOD" options={MOODS} selected={state.selectedMood} onSelect={(m) => handleStateUpdate('selectedMood', m as MoodType)} emojiMap={MOOD_ATTRIBUTES} />
                    <SelectionGrid title="STYLE" options={STYLES} selected={state.selectedStyle} onSelect={(s) => handleStateUpdate('selectedStyle', s as StyleType)} emojiMap={STYLE_ATTRIBUTES} />
                </div>
                
                <div className="w-full lg:w-1/3 flex flex-col items-center">
                    <div className="w-full max-w-sm sticky top-8 flex flex-col items-center gap-4">
                        <div className="w-full aspect-square bg-gray-200 rounded-3xl flex items-center justify-center p-4 border-4 border-black/10 shadow-inner relative overflow-hidden">
                            {state.isGeneratingImage ? <div className="w-12 h-12 border-4 border-t-purple-500 border-gray-400 rounded-full animate-spin"></div> :
                             state.imageGenerationError ? <p className="relative z-10 text-red-500 text-center text-sm p-4">{state.imageGenerationError}</p> :
                             state.characterImageUrl ? <img src={state.characterImageUrl} alt="Generated Character" className="w-full h-full object-contain"/> :
                             <div className="absolute inset-0 flex items-center justify-center p-4">
                                <img src={placeholderImageUrl} alt="Placeholder" className="absolute inset-0 w-full h-full object-cover opacity-20"/>
                                <p className="relative text-black/30 text-center">Select all attributes and click "Generate Image" to see your character!</p>
                             </div>
                            }
                        </div>

                        <div className="grid grid-cols-3 gap-2 w-full">
                            <button onClick={handleGenerateImage} disabled={!isEverythingSelected || state.isGeneratingImage} className="voice-creator-button col-span-2 text-lg font-bold bg-purple-500 text-white p-3 rounded-xl disabled:bg-gray-400">Generate Image</button>
                            <button onClick={handleRandomize} className="voice-creator-button bg-yellow-400 text-black p-3 rounded-xl flex items-center justify-center"><Dice5 size={24} /></button>
                        </div>
                        <button onClick={() => setShowPromptModal(true)} disabled={!isEverythingSelected} className="voice-creator-button w-full text-sm bg-gray-700 text-white p-2 rounded-xl flex items-center justify-center gap-2 disabled:bg-gray-400">
                           <Code size={16} /> View System Prompt
                        </button>

                        <div className="w-full mt-4 flex flex-col items-center gap-3">
                            <button 
                                onClick={chatRef.current ? stopConversation : startConversation}
                                disabled={!isEverythingSelected}
                                className={`voice-creator-button w-48 h-48 rounded-full flex flex-col items-center justify-center text-white font-bold text-xl transition-colors duration-300 disabled:bg-gray-400 disabled:cursor-not-allowed
                                    ${micStatus.color}
                                `}
                            >
                                {micStatus.icon}
                                <span>{micStatus.text}</span>
                            </button>
                             {chatRef.current && (
                                <button onClick={stopConversation} className="text-sm text-gray-600 hover:underline">Stop Conversation</button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
