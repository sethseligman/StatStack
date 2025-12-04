import { challenges } from '../challenges';
import { Link } from 'react-router-dom';

export const LobbyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h1 className="font-serif text-4xl font-bold mb-3 text-gray-900 dark:text-white">
          Choose Your Challenge
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-lg mb-12">
          Test your NFL knowledge with our collection of challenges.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {challenges.map((challenge) => (
            <Link
              key={challenge.id}
              to={`/game/${challenge.id}`}
              className={`block rounded-2xl transition-all duration-200 hover:shadow-lg hover:-translate-y-[1px] cursor-pointer ${
                challenge.id === 'qb-wins' 
                  ? 'bg-transparent border-0 p-0' 
                  : 'bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-8'
              }`}
            >
              {challenge.id === 'qb-wins' ? (
                <img 
                  src="/qb_test.beta.png" 
                  alt="QB Wins Game Tile" 
                  className="w-full h-auto rounded-xl object-cover" 
                />
              ) : (
                <>
                  <div className="text-4xl mb-4">{challenge.icon}</div>
                  <h2 className="font-serif text-2xl font-semibold mb-2 text-gray-900 dark:text-white">
                    {challenge.title}
                  </h2>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {challenge.statKey && <span>Stat: {challenge.statKey}</span>}
                  </div>
                </>
              )}
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}; 