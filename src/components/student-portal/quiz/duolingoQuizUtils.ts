import { soundEffects } from '../../../utils/soundEffects';

export type MascotSpecies = 'owl' | 'dolphin' | 'parrot';

export const shuffleArray = <T,>(arr: T[]): T[] => {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const playSynthSound = (type: 'correct' | 'wrong' | 'complete' | 'click' | 'popup') => {
  if (type === 'correct') {
    soundEffects.playCorrect();
  } else if (type === 'wrong') {
    soundEffects.playWrong();
  } else if (type === 'complete') {
    soundEffects.playQuizComplete();
  } else if (type === 'click') {
    soundEffects.playClick();
  } else if (type === 'popup') {
    soundEffects.playTab();
  }
};

export const MOTIVATIONAL_MESSAGES = [
  'Cố lên bạn ơi! Bạn đang làm rất tốt đấy! 🦉',
  'Luyện tập mỗi ngày giúp bộ não học từ vựng nhanh hơn gấp 10 lần! 🔥',
  'Wow! Tư duy rất nhạy bén! Tiếp tục giữ vững phong độ nhé! 🌟',
  'Đừng sợ sai! Sai sót giúp chúng ta phát triển phản xạ hoàn hảo! 💪',
  'Mỗi câu hỏi là một bước tiến đến sự tinh thông! Tiến lên nào! 🚀',
  'Bạn thông minh tuyệt vời! Gần chạm mốc hoàn thành rồi! 🏆',
  'Hãy hít một hơi thật sâu và tiếp tục bứt phá giới hạn nhé! 🧘',
  'Bạn đang đi đúng hướng rồi đó, hãy tin tưởng vào bản thân nhé! 💖',
  'Kiên trì chính là chiếc chìa khóa vạn năng dẫn tới thành công! 🔑',
  'Mỗi bước đi nhỏ hôm nay sẽ tạo nên một hành trình vĩ đại ngày mai! 🌌',
  'Tuyệt vời chưa kìa! Điểm số đang vẫy gọi bạn phía trước đó! 💫',
  'Không có gì có thể làm khó được sự tập trung phi thường của bạn! 🎯',
  'Não bộ của bạn đang phát ra những tia sáng trí tuệ rực rỡ đấy! ⚡',
  'Bạn đang biến những thử thách khó khăn thành cơ hội tỏa sáng! ✨',
  'Chăm chỉ hôm nay, gặt hái quả ngọt ngày mai! Tiếp tục tiến lên nào! 🌾',
  'Thần thái tự tin và sự nhẫn nại chính là siêu năng lực của bạn! 🦸',
  'Bạn học hỏi cực kỳ nhanh! Cứ đà này bạn sẽ sớm vô địch học đường! 🥇',
  'Chỉ một vài câu nữa thôi là bạn đã chinh phục được đỉnh núi này rồi! 🏔️',
  'Các thầy cô và bạn bè tại TutorFlow luôn tự hào về nỗ lực tuyệt vời của bạn! 🏫',
  'Phản xạ của bạn nhạy như chớp vậy! Quá đỉnh luôn bạn ơi! ⚡',
  'Mỗi câu trả lời đúng hay sai đều giúp bạn tích lũy thêm 100 điểm kinh nghiệm! 🎮',
  'Hãy mỉm cười và giữ vững ngọn lửa đam mê trong tim nhé! 🥰',
  'Tuyệt đỉnh cú mèo! Sự kiên nhẫn của bạn đúng là không có đối thủ! 🦉',
  'Cá heo nhảy múa chúc mừng bước tiến vượt bậc của bạn hôm nay! 🐬',
  'Chú vẹt sắc màu đang reo hò cổ vũ cho tinh thần học tập của bạn đó! 🦜',
  'Hãy tin vào quá trình tự học nhé! Bạn đang giỏi lên từng giây! 📈',
  'Không có khó khăn nào có thể cản bước bạn, bạn quả là một chiến binh học tập cừ khôi! ⚔️',
  "Hãy nhớ rằng: 'Thiên tài chỉ có 1% năng khiếu bẩm sinh, 99% còn lại là nhờ nỗ lực'! Bạn chính là minh chứng! 💡",
  'Mỗi khi bạn vượt qua một câu hỏi, thế giới lại có thêm một người thông thái! 🌍',
  'Tuyệt vời ông mặt trời! Hãy tỏa sáng rực rỡ như ánh bình minh hôm nay nhé! ☀️',
  'TutorFlow đồng hành cùng sự bứt phá vượt bậc của bạn! Cố lên nào! 🚀',
];

export const PRAISE_MESSAGES = [
  'Xuất sắc quá bạn ơi! 🌟',
  'Chính xác tuyệt vời! 🎉',
  'Quá siêu đẳng! 🏆',
  'Bộ não thiên tài là đây! 🧠⚡',
  'Không thể tin được, quá chuẩn! ✨',
  'Tuyệt đỉnh cú mèo! 🦉',
  'Đúng rồi! Bạn giỏi quá! 💖',
  'Trí tuệ vượt bậc! 🚀',
  'Thật không thể cản phá! 🔥',
  'Đáp án hoàn hảo! 💎',
];
